import re

def fix_dashboard():
    with open('frontend/src/components/sections/Dashboard.js', 'r', encoding='utf-8') as f:
        content = f.read()

    # The broken classNames:
    # <div key={rappel.id} className={p-4 border rounded-xl flex items-start space-x-3 transition-all hover:border-slate-300 }>
    content = content.replace(
        "<div key={rappel.id} className={p-4 border rounded-xl flex items-start space-x-3 transition-all hover:border-slate-300 }>",
        "<div key={rappel.id} className={p-4 border rounded-xl flex items-start space-x-3 transition-all hover:border-slate-300 }>"
    )

    # <button ... className={mt-0.5 rounded-lg p-2  hover:bg-slate-200 transition-colors}
    content = content.replace(
        "className={mt-0.5 rounded-lg p-2  hover:bg-slate-200 transition-colors}",
        "className={mt-0.5 rounded-lg p-2  hover:bg-slate-200 transition-colors}"
    )

    # <p className={text-sm font-bold }>
    # Wait, let's see what is on line 218. Let's just fix the <p
    content = re.sub(
        r'<p className=\{text-sm font-bold[^\}]*\}>',
        r'<p className={	ext-sm font-bold }>',
        content
    )

    with open('frontend/src/components/sections/Dashboard.js', 'w', encoding='utf-8') as f:
        f.write(content)

fix_dashboard()
print("Fixed backticks in Dashboard.js again")
