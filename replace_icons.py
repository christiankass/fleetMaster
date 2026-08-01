import os
import re

emoji_to_lucide = {
    '👑': 'ShieldAlert',
    '👔': 'Briefcase',
    '💰': 'BadgeDollarSign',
    '👤': 'User',
    '🔧': 'Wrench',
    '⚙️': 'Settings',
    '🛡️': 'ShieldCheck',
    '🏢': 'Building2',
    '📁': 'FolderOpen',
    '🔒': 'Lock',
    '👥': 'Users',
    '🖼️': 'Image',
    '📋': 'Clipboard',
    '🏦': 'Landmark',
    '🚀': 'Rocket',
    '📖': 'BookOpen',
    '📦': 'Package',
    '🗄️': 'Database',
    '💾': 'Save',
    '✏️': 'Edit',
    '🗑️': 'Trash2',
    '✅': 'CheckCircle',
    '❌': 'XCircle',
    '⚠️': 'AlertTriangle',
    '➕': 'Plus',
    '🔄': 'RefreshCw',
    '📅': 'Calendar',
    '⚡': 'Zap',
    '📧': 'Mail',
    '🏷️': 'Tag',
    '🙈': 'EyeOff',
    '👁️': 'Eye',
    '✓': 'Check'
}

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original_content = content
    imports_needed = set()

    # Special handling for ROLES_CONFIG in Settings.js and UserManagement.js
    for emoji, component in emoji_to_lucide.items():
        if emoji in content:
            imports_needed.add(component)
            # Replace emoji with component. If it's in a string like '👑', we can't easily replace it with <ShieldAlert /> without breaking syntax if we're not careful.
            # But wait, in JSX, text nodes are free. In strings, they need quotes.
            # We can use a regex to replace string literals containing just the emoji with the component
            content = re.sub(f"'{emoji}'", f"<{component} size={{16}} />", content)
            content = re.sub(f'"{emoji}"', f"<{component} size={{16}} />", content)
            # What about emojis in text? Like >👑 Admin<
            # This is hard to catch without a proper parser.
            # I will just replace the emoji with <Component className="inline w-4 h-4 mr-1" />
            # Let's replace raw emojis not in quotes
            content = content.replace(emoji, f"<{component} className='inline w-4 h-4 mr-1' />")

    # Add imports if needed
    if imports_needed and content != original_content:
        # Clean up some cases where we did <Component... /> inside a string literal which became messed up
        # Actually this naive replace will break JS syntax!

        pass
