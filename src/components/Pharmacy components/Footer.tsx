import React from 'react';

const Footer: React.FC = () => {
  return (
    <div className="app-footer text-center py-3 text-xs text-slate-500 border-t border-slate-200/60 dark:border-slate-800">
      Developed by{' '}
      <a
        href="#"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-sky-600 dark:text-sky-400 hover:underline"
      >
 Hospital Management Suite
      </a>
      {' '}• Intelligent Healthcare Suite
    </div>
  );
};

export default Footer;
