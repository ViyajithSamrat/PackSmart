import React, { Component } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import CreateTrip from './pages/CreateTrip';
import TripDetails from './pages/TripDetails';
import PackingPage from './pages/PackingPage';
import AlgorithmPage from './pages/AlgorithmPage';
import NotFound from './pages/NotFound';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorStr: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorStr: error.toString() };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen pt-24 px-4 flex flex-col items-center justify-center text-center">
          <div className="text-6xl mb-4">💥</div>
          <h1 className="font-display text-3xl font-bold text-red-400 mb-2">Something went wrong.</h1>
          <p className="text-slate-400 mb-6">{this.state.errorStr}</p>
          <button onClick={() => window.location.reload()} className="btn-primary">Reload Page</button>
        </div>
      );
    }
    return this.props.children; 
  }
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-base)' }}>
        <Navbar />
        <Toaster />
        <main className="flex-grow">
          <ErrorBoundary>
            <Routes>
              <Route path="/"          element={<Dashboard />} />
              <Route path="/trip/new"  element={<CreateTrip />} />
              <Route path="/trip/:id"  element={<TripDetails />} />
              <Route path="/pack/:id"  element={<PackingPage />} />
              <Route path="/algorithm" element={<AlgorithmPage />} />
              <Route path="*"          element={<NotFound />} />
            </Routes>
          </ErrorBoundary>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
