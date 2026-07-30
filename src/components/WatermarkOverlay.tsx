import React from 'react';
import { dbInstance } from '../lib/storage';
import defaultSchoolLogo from '../assets/images/school_logo_1784686263773.jpg';

interface WatermarkOverlayProps {
  className?: string;
  logoSize?: string;
  opacity?: string;
  showText?: boolean;
}

export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({
  className = '',
  logoSize = 'w-64 h-64 sm:w-80 sm:h-80 md:w-[400px] md:h-[400px]',
  opacity = 'opacity-[0.10] print:opacity-[0.14]',
  showText = true,
}) => {
  const [currentLogo, setCurrentLogo] = React.useState(() => dbInstance.getAppLogo() || defaultSchoolLogo);

  React.useEffect(() => {
    const handleUpdate = () => {
      setCurrentLogo(dbInstance.getAppLogo() || defaultSchoolLogo);
    };
    window.addEventListener('pouhe_config_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('pouhe_config_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center pointer-events-none overflow-hidden select-none z-0 print:hidden no-export watermark-overlay ${className}`}
      aria-hidden="true"
    >
      <img
        src={currentLogo}
        alt="Watermark SMA Negeri 1 Popayato"
        className={`${logoSize} object-contain ${opacity} filter drop-shadow-sm transition-opacity duration-300 print:hidden no-export`}
        referrerPolicy="no-referrer"
      />
      {showText && (
        <div className={`mt-3 flex flex-col items-center text-center ${opacity} print:hidden no-export`}>
          <span className="font-extrabold tracking-widest uppercase text-xs sm:text-sm text-gray-900">
            SMA NEGERI 1 POPAYATO
          </span>
          <span className="text-[10px] font-semibold text-gray-700 tracking-wider uppercase">
            Hasil Belajar Siswa
          </span>
        </div>
      )}
    </div>
  );
};

export default WatermarkOverlay;
