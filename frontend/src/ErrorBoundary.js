import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '', errorStack: '' };
  }

  static getDerivedStateFromError(error) {
    // Met à jour l'état pour afficher l'interface de fallback au prochain rendu
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Filtrer les erreurs ResizeObserver qui ne sont pas critiques
    if (error.message && error.message.includes('ResizeObserver')) {
      console.warn('ResizeObserver error supprimée par ErrorBoundary:', error.message);
      // Ne pas considérer comme erreur critique
      this.setState({ hasError: false });
      return;
    }

    // Log des erreurs réelles
    console.error('ErrorBoundary a capturé une erreur:', error, errorInfo);
    
    this.setState({
      errorMessage: error.message || 'Erreur inconnue',
      errorStack: error.stack || '',
    });
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '', errorStack: '' });
    // Recharger la page pour un reset complet
    window.location.reload();
  }

  render() {
    if (this.state.hasError) {
      // Interface de fallback personnalisée
      return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-2xl w-full">
            <div className="flex items-center mb-6">
              <div className="bg-red-100 rounded-full p-3 mr-4">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Une erreur s'est produite</h2>
                <p className="text-gray-600">L'application a rencontré un problème inattendu.</p>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-md p-4 mb-6">
              <h3 className="font-medium text-gray-900 mb-2">Détails de l'erreur:</h3>
              <p className="text-sm text-red-600 mb-2">{this.state.errorMessage}</p>
              {process.env.NODE_ENV === 'development' && (
                <details className="text-xs text-gray-500">
                  <summary className="cursor-pointer">Stack trace (développement)</summary>
                  <pre className="mt-2 whitespace-pre-wrap">{this.state.errorStack}</pre>
                </details>
              )}
            </div>
            
            <div className="flex gap-4">
              <button
                onClick={this.handleReset}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
              >
                Recharger l'application
              </button>
              <button
                onClick={() => window.history.back()}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 transition"
              >
                Retour
              </button>
            </div>
            
            <div className="mt-6 text-sm text-gray-500">
              <p>Si le problème persiste, veuillez contacter le support technique.</p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;