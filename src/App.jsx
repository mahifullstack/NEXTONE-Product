import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { TaskProvider } from './context/TaskContext.jsx';
import { TaskRoutes } from './routes/TaskRoutes.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <TaskProvider>
          <TaskRoutes />
        </TaskProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;