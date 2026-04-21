import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen pt-24 px-4 flex flex-col items-center justify-center text-center">
      <div className="relative mb-8">
        <div className="w-24 h-24 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
          <span className="text-5xl">🧭</span>
        </div>
        <div className="absolute inset-0 bg-indigo-500/10 blur-xl -z-10 rounded-full" />
      </div>
      
      <h1 className="font-display text-4xl sm:text-5xl font-bold gradient-text mb-4">
        404 — Lost in Transit
      </h1>
      <p className="text-slate-400 max-w-md mx-auto mb-8 leading-relaxed">
        We couldn't track down the page you're looking for. It might have been packed in the wrong bag or moved to a different terminal.
      </p>
      
      <Link to="/" className="btn-primary">
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
