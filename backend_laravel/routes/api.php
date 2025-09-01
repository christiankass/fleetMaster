<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\ProduitController;
use App\Http\Controllers\FactureController;
use App\Http\Controllers\DevisController;
use App\Http\Controllers\PaiementController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\ParametreController;
use App\Http\Controllers\Api\EntrepotController;
use App\Http\Controllers\Api\OutilController;
use App\Http\Controllers\Api\AffectationOutilController;
use App\Http\Controllers\Api\RapportController;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


// Routes d'authentification (pas de middleware auth)
Route::post('auth/login', [AuthController::class, 'login']);
Route::post('auth/register', [AuthController::class, 'register']);

// Routes d'authentification protégées
Route::middleware('auth:api')->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::post('auth/refresh', [AuthController::class, 'refresh']);
});

// Routes publiques de test
Route::get('test', function () {
    return response()->json([
        'message' => 'FacturApp API Laravel est fonctionnel !',
        'version' => '1.0.0',
        'framework' => 'Laravel 11',
        'database' => 'MySQL',
        'timestamp' => now()->toISOString(),
        'routes' => [
            'auth' => '/api/auth/*',
            'clients' => '/api/clients',
            'produits' => '/api/produits',
            'factures' => '/api/factures',
            'devis' => '/api/devis',
            'paiements' => '/api/paiements',
            'stripe' => '/api/payments/checkout/*',
            'entrepots' => '/api/entrepots',
            'outils' => '/api/outils',
            'affectations' => '/api/affectations',
            'rapports' => '/api/rapports/*'
        ]
    ]);
});

// Routes protégées par authentification
Route::middleware('auth:api')->group(function () {
    
// Routes Clients
Route::apiResource('clients', ClientController::class);
Route::post('clients/{client}/factures', [FactureController::class, 'store']);
Route::get('clients/{client}/factures', [FactureController::class, 'getClientFactures']);

// Routes Produits
Route::apiResource('produits', ProduitController::class);

// Routes Factures
Route::apiResource('factures', FactureController::class);
Route::post('factures/{facture}/paiements', [PaiementController::class, 'store']);
Route::get('factures/{facture}/download', [FactureController::class, 'download']);

// Routes Devis
Route::apiResource('devis', DevisController::class);
Route::post('devis/{devis}/convert', [DevisController::class, 'convertToFacture']);
Route::get('devis/{devis}/download', [DevisController::class, 'download']);

// Routes Paiements
Route::apiResource('paiements', PaiementController::class);
Route::get('paiements/facture/{facture}', [PaiementController::class, 'getFacturePaiements']);

// Routes Paramètres (Support uniquement)
Route::get('parametres', [ParametreController::class, 'index']);
Route::post('parametres/taux-change', [ParametreController::class, 'updateTauxChange']);
Route::get('parametres/logs', [ParametreController::class, 'getLogs']);
Route::post('parametres/backup', [ParametreController::class, 'backupDatabase']);
Route::get('parametres/health', [ParametreController::class, 'healthCheck']);

// Routes Entrepôts (Manager/Admin)
Route::apiResource('entrepots', EntrepotController::class);
Route::get('entrepots/{entrepot}/validation', [EntrepotController::class, 'validation']);

// Routes Outils (Technicien/Manager/Admin)
Route::get('outils/stats', [OutilController::class, 'stats']);
Route::apiResource('outils', OutilController::class);
Route::post('outils/{outil}/approvisionner', [OutilController::class, 'approvisionner']);
Route::get('outils/{outil}/mouvements', [OutilController::class, 'mouvements']);

// Routes Affectations d'outils (Manager/Admin)
Route::get('affectations/stats', [AffectationOutilController::class, 'stats']);
Route::get('affectations/techniciens', [AffectationOutilController::class, 'techniciens']);
Route::apiResource('affectations', AffectationOutilController::class)->except(['update']);
Route::post('affectations/{affectation}/retourner', [AffectationOutilController::class, 'retourner']);

// Routes Rapports (Technicien/Manager/Admin)
Route::prefix('rapports')->group(function () {
    Route::get('mouvements', [RapportController::class, 'mouvements']);
    Route::get('stock-par-entrepot', [RapportController::class, 'stockParEntrepot']);
    Route::get('entrepot/{entrepot}/detail', [RapportController::class, 'detailEntrepot']);
    Route::get('dashboard', [RapportController::class, 'dashboard']);
    Route::post('export', [RapportController::class, 'export']);
});

// Alias pour compatibilité avec l'ancien système
Route::get('outils/rapports/mouvements', [RapportController::class, 'mouvements']);
Route::get('outils/rapports/stock-par-entrepot', [RapportController::class, 'stockParEntrepot']);

});
