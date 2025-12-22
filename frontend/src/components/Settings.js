import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Settings = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSettings(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Erreur lors du chargement des paramètres:', error);
      setMessage('Erreur lors du chargement des paramètres');
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings({ ...settings, [name]: value });
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingLogo(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/api/settings/upload-logo`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setSettings({ ...settings, logo_url: response.data.logo_url });
      setMessage('Logo uploadé avec succès !');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Erreur lors de l\'upload du logo:', error);
      setMessage('Erreur lors de l\'upload du logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/settings`, settings, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage('Paramètres sauvegardés avec succès !');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      setMessage('Erreur lors de la sauvegarde des paramètres');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className=\"flex justify-center items-center h-64\"><div className=\"text-lg\">Chargement...</div></div>;
  }

  return (
    <div className=\"max-w-6xl mx-auto p-6\">\n      <div className=\"mb-6\">\n        <h1 className=\"text-3xl font-bold text-gray-900 dark:text-white\">⚙️ Paramètres de l'entreprise</h1>\n        <p className=\"text-gray-600 dark:text-gray-400 mt-2\">Personnalisez les informations qui apparaîtront sur vos factures et documents</p>\n      </div>\n\n      {message && (\n        <div className={`p-4 mb-6 rounded-lg ${message.includes('Erreur') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>\n          {message}\n        </div>\n      )}\n\n      {/* Logo */}\n      <div className=\"bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6\">\n        <h2 className=\"text-xl font-bold text-gray-900 dark:text-white mb-4\">🖼️ Logo de l'entreprise</h2>\n        <div className=\"flex items-center gap-6\">\n          {settings?.logo_url && (\n            <div className=\"w-32 h-32 border-2 border-gray-300 rounded-lg flex items-center justify-center overflow-hidden\">\n              <img src={`${API_URL}${settings.logo_url}`} alt=\"Logo\" className=\"max-w-full max-h-full object-contain\" />\n            </div>\n          )}\n          <div>\n            <label className=\"bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg cursor-pointer inline-block transition\">\n              {uploadingLogo ? 'Upload en cours...' : 'Choisir un logo'}\n              <input type=\"file\" accept=\"image/*\" onChange={handleLogoUpload} className=\"hidden\" disabled={uploadingLogo} />\n            </label>\n            <p className=\"text-sm text-gray-600 dark:text-gray-400 mt-2\">Formats acceptés : JPG, PNG, SVG (max 2MB)</p>\n          </div>\n        </div>\n      </div>\n\n      {/* Informations générales */}\n      <div className=\"bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6\">\n        <h2 className=\"text-xl font-bold text-gray-900 dark:text-white mb-4\">📋 Informations générales</h2>\n        <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Nom de l'entreprise</label>\n            <input type=\"text\" name=\"nom_entreprise\" value={settings?.nom_entreprise || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Site web</label>\n            <input type=\"text\" name=\"website\" value={settings?.website || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Email principal</label>\n            <input type=\"email\" name=\"email\" value={settings?.email || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Téléphone 1</label>\n            <input type=\"text\" name=\"telephone1\" value={settings?.telephone1 || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Téléphone 2</label>\n            <input type=\"text\" name=\"telephone2\" value={settings?.telephone2 || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div className=\"md:col-span-2\">\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Adresse complète</label>\n            <textarea name=\"adresse\" value={settings?.adresse || ''} onChange={handleChange} rows=\"2\" className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n        </div>\n      </div>\n\n      {/* Coordonnées bancaires */}\n      <div className=\"bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6\">\n        <h2 className=\"text-xl font-bold text-gray-900 dark:text-white mb-4\">🏦 Coordonnées bancaires</h2>\n        <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">SWIFT/BIC</label>\n            <input type=\"text\" name=\"swift_bic\" value={settings?.swift_bic || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">IBAN</label>\n            <input type=\"text\" name=\"iban\" value={settings?.iban || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Compte bancaire</label>\n            <input type=\"text\" name=\"compte_bancaire\" value={settings?.compte_bancaire || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">RCCM</label>\n            <input type=\"text\" name=\"rccm\" value={settings?.rccm || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">IDNAT</label>\n            <input type=\"text\" name=\"idnat\" value={settings?.idnat || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Ecobank</label>\n            <input type=\"text\" name=\"ecobank\" value={settings?.ecobank || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n        </div>\n      </div>\n\n      {/* Contact principal */}\n      <div className=\"bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6\">\n        <h2 className=\"text-xl font-bold text-gray-900 dark:text-white mb-4\">👤 Contact principal</h2>\n        <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4\">\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Nom complet</label>\n            <input type=\"text\" name=\"contact_nom\" value={settings?.contact_nom || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Titre/Poste</label>\n            <input type=\"text\" name=\"contact_titre\" value={settings?.contact_titre || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Département</label>\n            <input type=\"text\" name=\"contact_departement\" value={settings?.contact_departement || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div>\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Téléphone</label>\n            <input type=\"text\" name=\"contact_telephone\" value={settings?.contact_telephone || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n          <div className=\"md:col-span-2\">\n            <label className=\"block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2\">Email</label>\n            <input type=\"email\" name=\"contact_email\" value={settings?.contact_email || ''} onChange={handleChange} className=\"w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white\" />\n          </div>\n        </div>\n      </div>\n\n      {/* Bouton de sauvegarde */}\n      <div className=\"flex justify-end\">\n        <button onClick={handleSave} disabled={saving} className=\"bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed\">\n          {saving ? 'Sauvegarde en cours...' : '💾 Sauvegarder les paramètres'}\n        </button>\n      </div>\n    </div>\n  );\n};\n\nexport default Settings;
