import os

filepath = 'frontend/src/components/Settings.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add uploadingAvatar state
if 'const [uploadingAvatar, setUploadingAvatar] = useState(false);' not in content:
    content = content.replace("const [uploadingLogo, setUploadingLogo] = useState(false);", "const [uploadingLogo, setUploadingLogo] = useState(false);\n  const [uploadingAvatar, setUploadingAvatar] = useState(false);")

# 2. Add profile.avatar_url to state
content = content.replace("telephone: ''", "telephone: '',\n    avatar_url: ''")

# 3. Add handleAvatarUpload function
avatar_upload_func = '''
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAvatar(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(${API_URL}/api/auth/upload-avatar, formData, {
        headers: {
          Authorization: Bearer ,
          'Content-Type': 'multipart/form-data'
        }
      });
      setProfile({ ...profile, avatar_url: response.data.avatar_url });
      setMessage('Avatar uploadé avec succès !');
      setTimeout(() => setMessage(''), 3000);
      
      // Update local storage if needed
      const userStr = localStorage.getItem('user');
      if (userStr) {
          try {
              const userObj = JSON.parse(userStr);
              userObj.avatar_url = response.data.avatar_url;
              localStorage.setItem('user', JSON.stringify(userObj));
              // Also dispatch a custom event to update AppContext if needed
              window.dispatchEvent(new Event('avatarUpdated'));
          } catch(e) {}
      }
    } catch (error) {
      console.error('Erreur lors de l\\'upload de l\\'avatar:', error);
      setMessage('Erreur lors de l\\'upload de l\\'avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

'''
if 'handleAvatarUpload = async' not in content:
    content = content.replace("const handleLogoUpload = async (e) => {", avatar_upload_func + "const handleLogoUpload = async (e) => {")

# 4. Add UI to the Profil tab
ui_search = '''<h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4"><User className="inline w-4 h-4 mr-1" /> Informations personnelles</h2>'''
ui_replace = '''<h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4"><User className="inline w-4 h-4 mr-1" /> Informations personnelles</h2>
              <div className="flex items-center gap-6 mb-6">
                {profile?.avatar_url ? (
                  <div className="w-24 h-24 border-2 border-gray-300 rounded-full flex items-center justify-center overflow-hidden bg-gray-100">
                    <img src={${API_URL}} alt="Avatar" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-24 h-24 border-2 border-gray-300 rounded-full flex items-center justify-center overflow-hidden bg-gray-100 text-gray-500">
                    <User className="w-12 h-12" />
                  </div>
                )}
                <div>
                  <label className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg cursor-pointer inline-block transition text-sm font-medium">
                    {uploadingAvatar ? 'Upload en cours...' : 'Changer d\\'avatar'}
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={uploadingAvatar} />
                  </label>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">JPG, PNG (max 2MB)</p>
                </div>
              </div>'''

# First try to replace with exactly what's there
content = content.replace(ui_search, ui_replace)

# If it failed because of formatting:
if '<div className="flex items-center gap-6 mb-6">' not in content:
    content = content.replace('mr-1" /> Informations personnelles</h2>', 'mr-1" /> Informations personnelles</h2>\n              <div className="flex items-center gap-6 mb-6">\n                {profile?.avatar_url ? (\n                  <div className="w-24 h-24 border-2 border-gray-300 rounded-full flex items-center justify-center overflow-hidden bg-gray-100">\n                    <img src={${API_URL}} alt="Avatar" className="w-full h-full object-cover" />\n                  </div>\n                ) : (\n                  <div className="w-24 h-24 border-2 border-gray-300 rounded-full flex items-center justify-center overflow-hidden bg-gray-100 text-gray-500">\n                    <User className="w-12 h-12" />\n                  </div>\n                )}\n                <div>\n                  <label className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg cursor-pointer inline-block transition text-sm font-medium">\n                    {uploadingAvatar ? \'Upload en cours...\' : \'Changer d\\\'avatar\'}\n                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={uploadingAvatar} />\n                  </label>\n                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">JPG, PNG (max 2MB)</p>\n                </div>\n              </div>')


with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed Settings.js")
