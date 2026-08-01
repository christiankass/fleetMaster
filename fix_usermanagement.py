import os

filepath = 'frontend/src/components/UserManagement.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

search = '''<div className={h-10 w-10 rounded-full flex items-center justify-center  text-gray-700 font-bold}>
                                                    {getRoleEmoji(userItem.role)}
                                                </div>'''
replace = '''<div className={h-10 w-10 rounded-full flex items-center justify-center  overflow-hidden text-gray-700 font-bold}>
                                                    {userItem.avatar_url ? (
                                                      <img src={${process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001'}} alt="Avatar" className="w-full h-full object-cover" />
                                                    ) : (
                                                      getRoleEmoji(userItem.role)
                                                    )}
                                                </div>'''

if search in content:
    content = content.replace(search, replace)
else:
    print("Could not find exact match in UserManagement.js")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
