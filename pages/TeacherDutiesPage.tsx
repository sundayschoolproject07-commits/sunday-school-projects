
import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storage';
import { Teacher, DUTY_TYPES } from '../types';
import { Check, X } from 'lucide-react';

const TeacherDutiesPage: React.FC = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // teacherId -> { dutyName -> boolean }
  const [duties, setDuties] = useState<Record<string, Record<string, boolean>>>({});

  useEffect(() => {
    // Fix: Await the Promise returned by getTeachers()
    const load = async () => {
        const data = await StorageService.getTeachers();
        setTeachers(data);
    };
    load();
  }, []);

  const toggleDuty = (teacherId: string, duty: string) => {
    setDuties(prev => ({
        ...prev,
        [teacherId]: {
            ...(prev[teacherId] || {}),
            [duty]: !prev[teacherId]?.[duty]
        }
    }));
  };

  const handleSave = () => {
    const records: any[] = [];
    Object.keys(duties).forEach(teacherId => {
        Object.keys(duties[teacherId]).forEach(dutyName => {
            records.push({
                id: Math.random().toString(36),
                teacherId,
                date: selectedDate,
                dutyName,
                completed: duties[teacherId][dutyName]
            });
        });
    });
    StorageService.saveDuties(records);
    alert('Duty Roster Updated');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Teacher Duties</h1>
         <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                    <th className="px-6 py-4 font-semibold text-gray-700 min-w-[200px]">Teacher</th>
                    {DUTY_TYPES.map(duty => (
                        <th key={duty} className="px-4 py-4 font-semibold text-gray-700 text-center min-w-[100px]">{duty}</th>
                    ))}
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {teachers.map(teacher => (
                    <tr key={teacher.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-800">{teacher.name}</td>
                        {DUTY_TYPES.map(duty => {
                            const isDone = duties[teacher.id]?.[duty] || false;
                            return (
                                <td key={duty} className="px-4 py-4 text-center">
                                    <button 
                                        onClick={() => toggleDuty(teacher.id, duty)}
                                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors mx-auto ${
                                            isDone ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-300 hover:bg-gray-200'
                                        }`}
                                    >
                                        {isDone ? <Check size={16} /> : <X size={16} />}
                                    </button>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
      </div>
      
      <div className="flex justify-end">
        <button onClick={handleSave} className="px-6 py-3 bg-primary-600 text-white rounded-lg shadow-lg shadow-primary-200 font-medium hover:bg-primary-700">
            Save Duty Roster
        </button>
      </div>
    </div>
  );
};

export default TeacherDutiesPage;