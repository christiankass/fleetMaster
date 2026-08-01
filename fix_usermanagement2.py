import os

filepath = 'frontend/src/components/UserManagement.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

search = '''<div className={h-10 w-10 rounded-full flex items-center justify-center  text-gray-700 font-bold}>
                                                    {getRoleEmoji(userItem.role)}
                                                </div>'''

replace = '''<div className={h-10 w-10 rounded-full flex items-center justify-center  overflow-hidden text-gray-700 font-bold}>
                                                    {userItem.avatar_url ? (
                                                      <img src={http://localhost:8001} alt="Avatar" className="w-full h-full object-cover" />
                                                    ) : (
                                                      getRoleEmoji(userItem.role)
                                                    )}
                                                </div>'''

# Let's do a more robust regex or just split and replace
lines = content.split('\n')
for i, line in enumerate(lines):
    if 'getRoleAvatarBg(userItem.role)' in line and 'getRoleEmoji(userItem.role)' in lines[i+1]:
        lines[i] = '                                                <div className={h-10 w-10 rounded-full flex items-center justify-center  overflow-hidden text-gray-700 font-bold}>'
        lines[i+1] = '                                                    {userItem.avatar_url ? (<img src={http://localhost:8001} alt="Avatar" className="w-full h-full object-cover" />) : (getRoleEmoji(userItem.role))}'
        break

with open(filepath, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
