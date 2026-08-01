import os

filepath = 'frontend/src/components/layout/Header.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

search = '''<div className="h-8 w-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">{user?.nom?.charAt(0) || 'U'}</span>
              </div>'''

replace = '''<div className="h-8 w-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center overflow-hidden">
                {user?.avatar_url ? (
                  <img src={http://localhost:8001} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-white text-sm font-medium">{user?.nom?.charAt(0) || 'U'}</span>
                )}
              </div>'''

if search in content:
    content = content.replace(search, replace)
else:
    # try flexible matching
    search2 = '<div className="h-8 w-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center \njustify-center">\n              <span className="text-white text-sm font-medium">{user?.nom?.charAt(0) || \'U\'}</span>\n              </div>'
    if search2 in content:
        content = content.replace(search2, replace)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed Header.js")
