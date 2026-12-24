import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlayerNavbar } from '@/components/common/PlayerNavbar';
import { LabInterior } from './LabInterior';

export const Lab19: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-navy bg-quest-radial text-cream pb-10 sm:pb-14">
      <PlayerNavbar />
      <main className="mx-auto max-w-6xl px-3 sm:px-4 pt-4 sm:pt-6 space-y-4">
        <LabInterior
          labId="lab-19"
          heightClass="h-[78svh] min-h-[470px] max-h-[680px] sm:h-[640px]"
          onBackToMap={() => navigate('/map?floor=first&highlight=ff-lab-19')}
        />
      </main>
    </div>
  );
};
