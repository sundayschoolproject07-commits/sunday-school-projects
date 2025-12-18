import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, UserCog, CalendarCheck, GraduationCap, Menu, X } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/students', label: 'Students', icon: Users },
    { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/academics', label: 'Academics', icon: GraduationCap },
    { to: '/teachers', label: 'Teachers', icon: UserCog },
  ];

  return (
    <div className="bg-gray-50 text-gray-900 min-h-screen flex flex-col md:flex-row font-sans">
      {/* Mobile Header */}
      <div className="md:hidden bg-secondary-900 text-white p-4 flex justify-between items-center shadow-md z-20 relative">
        <h1 className="text-xl font-bold">Sunday School</h1>
        <button onClick={() => setIsOpen(!isOpen)} className="text-white hover:text-primary-300">
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-10 w-64 bg-secondary-900 text-white transform transition-transform duration-200 ease-in-out shadow-xl
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
      `}>
        <div className="p-6 border-b border-secondary-800 hidden md:block">
          <h1 className="text-2xl font-bold text-white">Sunday School</h1>
          <p className="text-xs text-primary-300 mt-1">Management Portal</p>
        </div>

        <nav className="p-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200
                ${isActive 
                  ? 'bg-primary-500 text-white font-medium shadow-md shadow-primary-900/20' 
                  : 'text-secondary-200 hover:bg-secondary-800 hover:text-white'}
              `}
            >
              {({ isActive }) => (
                <>
                  <item.icon size={20} className={isActive ? 'text-white' : 'text-secondary-400'} />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 w-full p-4 border-t border-secondary-800 bg-secondary-950/50">
           <div className="flex items-center gap-3 px-4 py-2">
             <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">A</div>
             <div>
               <p className="text-sm font-medium text-white">Admin User</p>
               <p className="text-xs text-secondary-400">Super Admin</p>
             </div>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>

      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm z-0 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;