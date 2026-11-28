import { useEffect } from 'react';
import { AppShell } from './layouts/AppShell';
import { useAppStore } from './store/useAppStore';
import { HomePage } from './pages/HomePage';
import { CurriculumPage } from './pages/CurriculumPage';
import { LessonDetailPage } from './pages/LessonDetailPage';
import { Explore2DPage } from './pages/Explore2DPage';
import { Explore3DPage } from './pages/Explore3DPage';
import { AtlasPage } from './pages/AtlasPage';
import { TimelinePage } from './pages/TimelinePage';
import { MuseumPage } from './pages/MuseumPage';
import { CharactersPage } from './pages/CharactersPage';
import { SourcesPage } from './pages/SourcesPage';
import { MindMapFlashcardPage } from './pages/MindMapFlashcardPage';
import { GamesPage } from './pages/GamesPage';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { MatrixSpecPage } from './pages/MatrixSpecPage';
import { ExamBuilderPage } from './pages/ExamBuilderPage';
import { ExamShufflePage } from './pages/ExamShufflePage';
import { GraduationPrepPage } from './pages/GraduationPrepPage';
import { ClassroomPage } from './pages/ClassroomPage';
import { GradingStatsPage } from './pages/GradingStatsPage';
import { GuidePage } from './pages/GuidePage';
import { OfflineSettingsPage } from './pages/OfflineSettingsPage';

export default function App() {
  const { route, hydrateProgress } = useAppStore();

  useEffect(() => {
    hydrateProgress();
  }, [hydrateProgress]);

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'grade-10':
        return <CurriculumPage mode="grade-10" />;
      case 'grade-11':
        return <CurriculumPage mode="grade-11" />;
      case 'grade-12':
        return <CurriculumPage mode="grade-12" />;
      case 'topics':
        return <CurriculumPage mode="topics" />;
      case 'lesson':
        return <LessonDetailPage />;
      case 'explore-2d':
        return <Explore2DPage />;
      case 'explore-3d':
        return <Explore3DPage defaultSandtable={false} />;
      case 'sandtable':
        return <Explore3DPage defaultSandtable={true} />;
      case 'atlas':
        return <AtlasPage />;
      case 'timeline':
        return <TimelinePage />;
      case 'museum':
        return <MuseumPage />;
      case 'characters':
        return <CharactersPage />;
      case 'sources':
        return <SourcesPage />;
      case 'mindmap':
        return <MindMapFlashcardPage defaultTab="mindmap" />;
      case 'flashcards':
        return <MindMapFlashcardPage defaultTab="flashcards" />;
      case 'games':
        return <GamesPage />;
      case 'question-bank':
        return <QuestionBankPage />;
      case 'matrix':
        return <MatrixSpecPage defaultTab="matrix" />;
      case 'specification':
        return <MatrixSpecPage defaultTab="specification" />;
      case 'exam-builder':
        return <ExamBuilderPage />;
      case 'exam-shuffle':
        return <ExamShufflePage />;
      case 'graduation-prep':
      case 'review':
        return <GraduationPrepPage />;
      case 'classroom':
        return <ClassroomPage />;
      case 'grading-stats':
        return <GradingStatsPage />;
      case 'guide':
        return <GuidePage />;
      case 'offline-settings':
        return <OfflineSettingsPage />;
      default:
        return <HomePage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
}
