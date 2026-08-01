import re

def modify_app_context():
    with open('frontend/src/contexts/AppContext.js', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. State
    if "const [rappels, setRappels]" not in content:
        content = content.replace("const [stats, setStats] = useState({});", "const [stats, setStats] = useState({});\n const [rappels, setRappels] = useState([]);")
    
    # 2. Modals & Forms
    if "const [showRappelModal, setShowRappelModal]" not in content:
        content = content.replace("const [showRapportModal, setShowRapportModal] = useState(false);", "const [showRapportModal, setShowRapportModal] = useState(false);\n const [showRappelModal, setShowRappelModal] = useState(false);\n const [editingRappel, setEditingRappel] = useState(null);\n const [rappelForm, setRappelForm] = useState({ titre: '', description: '', date_prevue: '', client_id: '' });")

    # 3. API Load (in loadData)
    # the promise array
    if "apiCall('GET', '/api/rappels')" not in content:
        content = content.replace(
            "apiCall('GET', '/api/equipements'),\n apiCall('GET', '/api/settings')",
            "apiCall('GET', '/api/equipements'),\n apiCall('GET', '/api/settings'),\n apiCall('GET', '/api/rappels')"
        )
        # the destructured variables
        content = content.replace(
            "opportunitesRes, outilsRes, equipementsRes, settingsRes",
            "opportunitesRes, outilsRes, equipementsRes, settingsRes, rappelsRes"
        )
        # the setting part
        content = content.replace(
            "if (settingsRes.status === 'fulfilled') {",
            "if (rappelsRes.status === 'fulfilled') setRappels(rappelsRes.value.data || []);\n if (settingsRes.status === 'fulfilled') {"
        )
        
    # 4. saveRappel functions
    if "const saveRappel =" not in content:
        save_rappel_code = """
 // ===== FONCTIONS CRUD RAPPELS =====
 const saveRappel = useCallback(async (e) => {
 if(e) e.preventDefault();
 try {
 const rappelData = { ...rappelForm };
 if (editingRappel) {
 await apiCall('PUT', /api/rappels/, rappelData);
 } else {
 await apiCall('POST', '/api/rappels', rappelData);
 }
 const response = await apiCall('GET', '/api/rappels');
 setRappels(response.data || []);
 setShowRappelModal(false);
 setRappelForm({ titre: '', description: '', date_prevue: '', client_id: '' });
 setEditingRappel(null);
 showNotification(editingRappel ? 'Rappel modifié' : 'Rappel créé');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde rappel:', error);
 showNotification('Erreur lors de la sauvegarde du rappel', 'error');
 return false;
 }
 }, [rappelForm, editingRappel, apiCall, showNotification]);

 const deleteRappel = useCallback(async (id) => {
 try {
 await apiCall('DELETE', /api/rappels/);
 const response = await apiCall('GET', '/api/rappels');
 setRappels(response.data || []);
 showNotification('Rappel supprimé');
 } catch(err) {
 console.error('Erreur suppression rappel:', err);
 showNotification('Erreur suppression rappel', 'error');
 }
 }, [apiCall, showNotification]);
 
 const toggleRappelStatus = useCallback(async (rappel) => {
 try {
 const newStatus = rappel.statut === 'termine' ? 'en_attente' : 'termine';
 await apiCall('PUT', /api/rappels/, { ...rappel, statut: newStatus });
 const response = await apiCall('GET', '/api/rappels');
 setRappels(response.data || []);
 } catch(err) {
 console.error('Erreur statut rappel:', err);
 }
 }, [apiCall]);
"""
        content = content.replace("// ===== FONCTIONS CRUD CLIENTS =====", save_rappel_code + "\n // ===== FONCTIONS CRUD CLIENTS =====")

    # 5. Export values
    if "rappels," not in content:
        # Just find the provider value object and add these. I will use regex.
        value_match = re.search(r'value=\{\{(.*?)\}\}', content, re.DOTALL)
        if value_match:
            new_value = value_match.group(1) + ",\n rappels, showRappelModal, setShowRappelModal, rappelForm, setRappelForm, editingRappel, setEditingRappel, saveRappel, deleteRappel, toggleRappelStatus"
            content = content[:value_match.start(1)] + new_value + content[value_match.end(1):]

    with open('frontend/src/contexts/AppContext.js', 'w', encoding='utf-8') as f:
        f.write(content)

modify_app_context()
print("Successfully modified AppContext.js")
