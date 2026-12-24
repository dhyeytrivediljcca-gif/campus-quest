import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlayerNavbar } from '@/components/common/PlayerNavbar';
import { ClassroomInterior } from '@/components/classroom/ClassroomInterior';
import type { ClassroomId } from '@/types/classroom';

interface ClassroomPageProps {
  classroomId: ClassroomId;
}

export const ClassroomPage: React.FC<ClassroomPageProps> = ({ classroomId }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-navy bg-quest-radial text-cream pb-10 sm:pb-14">
      <PlayerNavbar />
      <main className="mx-auto max-w-6xl px-3 sm:px-4 pt-4 sm:pt-6">
        <ClassroomInterior
          classroomId={classroomId}
          heightClass="h-[78svh] min-h-[470px] max-h-[680px] sm:h-[660px]"
          onBackToMap={() => navigate(`/map?floor=first&highlight=ff-${classroomId}`)}
        />
      </main>
    </div>
  );
};
