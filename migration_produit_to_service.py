#!/usr/bin/env python3
"""
Script de migration pour remplacer 'produit' par 'service' dans tout le code
"""
import re
import os

def migrate_file(file_path):
    """Migre un fichier en remplaçant produit par service"""
    if not os.path.exists(file_path):
        print(f"❌ Fichier non trouvé: {file_path}")
        return False
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    
    # Remplacements pour le backend Python
    replacements = [
        # Collections et bases de données
        ('db.produits', 'db.services'),
        ('mouvements_stock', 'mouvements_services'),
        ('produits_stock_bas', 'services_stock_bas'),
        
        # Modèles et classes
        ('Produit(', 'Service('),
        ('response_model=Produit', 'response_model=Service'),
        ('response_model=List[Produit]', 'response_model=List[Service]'),
        ('produit: Produit', 'service: Service'),
        
        # Variables et paramètres
        ('produit_id:', 'service_id:'),
        ('produit_id"', 'service_id"'),
        ('produit_dict', 'service_dict'),
        ('demo_produits', 'demo_services'),
        ('get_produits', 'get_services'),
        ('create_produit', 'create_service'),
        ('update_produit', 'update_service'),
        ('delete_produit', 'delete_service'),
        ('get_produit', 'get_service'),
        
        # Endpoints API
        ('"/api/produits"', '"/api/services"'),
        ('"/api/produits/', '"/api/services/'),
        ('/api/produits', '/api/services'),
        
        # Messages et textes
        ('Produit non trouvé', 'Service non trouvé'),
        ('produit supprimé', 'service supprimé'),
        ('nom_produit', 'nom_service'),
        ('total_produits', 'total_services'),
        ('top_produits', 'top_services'),
    ]
    
    # Remplacements pour le frontend JavaScript/React
    js_replacements = [
        # Variables et états
        ('produits', 'services'),
        ('Produits', 'Services'),
        ('produit', 'service'),
        ('Produit', 'Service'),
        ('PRODUIT', 'SERVICE'),
        
        # API calls
        ("'/api/produits'", "'/api/services'"),
        ('"/api/produits"', '"/api/services"'),
        ('/api/produits', '/services'),
        
        # Labels et textes
        ('New Product', 'New Service'),
        ('Nouveau produit', 'Nouveau service'),
        ('Modifier produit', 'Modifier service'),
        ('Supprimer produit', 'Supprimer service'),
    ]
    
    # Appliquer les remplacements selon le type de fichier
    if file_path.endswith('.py'):
        for old, new in replacements:
            content = content.replace(old, new)
    elif file_path.endswith('.js') or file_path.endswith('.jsx'):
        for old, new in js_replacements:
            content = content.replace(old, new)
    
    # Sauvegarder seulement si des changements ont été faits
    if content != original_content:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"✅ Migré: {file_path}")
        return True
    else:
        print(f"⏭️  Aucun changement: {file_path}")
        return False

def main():
    """Fonction principale de migration"""
    files_to_migrate = [
        '/app/backend/server.py',
        '/app/frontend/src/App.js'
    ]
    
    migrated_count = 0
    for file_path in files_to_migrate:
        if migrate_file(file_path):
            migrated_count += 1
    
    print(f"\n🎉 Migration terminée: {migrated_count} fichier(s) migré(s)")

if __name__ == "__main__":
    main()