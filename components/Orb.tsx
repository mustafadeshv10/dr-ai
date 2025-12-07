
import React from 'react';

interface OrbProps {
  status: 'idle' | 'thinking';
}

const Orb: React.FC<OrbProps> = ({ status }) => {
  const orbClass = status === 'thinking' ? 'orb orb-thinking' : 'orb';

  return (
    <div className="flex justify-center items-center my-8">
      <div className={orbClass}></div>
    </div>
  );
};

export default Orb;
