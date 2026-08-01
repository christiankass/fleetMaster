import re

def modify_dashboard():
    with open('frontend/src/components/sections/Dashboard.js', 'r', encoding='utf-8') as f:
        content = f.read()

    # Add rappels to useApp destructuring
    if "rappels," not in content:
        content = content.replace(
            "const {\n stats,\n clients,",
            "const {\n stats,\n clients,\n rappels,\n setShowRappelModal,\n toggleRappelStatus,"
        )

    # Replace static reminders block
    static_reminders_regex = re.compile(
        r'<div className="space-y-4">\s*<div className="p-4 border border-slate-100 rounded-xl bg-white shadow-sm flex items-start space-x-3 transition-all hover:border-slate-200">.*?<p className="text-sm font-medium text-slate-500">\+ Ajouter un rappel</p>\s*</div>\s*</div>',
        re.DOTALL
    )

    dynamic_reminders = """<div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
  {rappels && rappels.length > 0 ? (
    rappels.map((rappel) => {
      const isPast = new Date(rappel.date_prevue) < new Date() && rappel.statut !== 'termine';
      const isDone = rappel.statut === 'termine';
      
      return (
        <div key={rappel.id} className={p-4 border rounded-xl flex items-start space-x-3 transition-all hover:border-slate-300 }>
          <button 
            onClick={() => toggleRappelStatus(rappel)}
            className={mt-0.5 rounded-lg p-2  hover:bg-slate-200 transition-colors}
          >
            {isDone ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
          </button>
          <div className="flex-1">
            <p className={	ext-sm font-bold }>
              {rappel.titre}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {new Date(rappel.date_prevue).toLocaleString('fr-FR', {
                weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
              })}
              {rappel.client_nom ?  - Client :  : ''}
            </p>
          </div>
        </div>
      );
    })
  ) : (
    <div className="p-4 border border-slate-100 rounded-xl bg-slate-50 text-center">
      <p className="text-sm font-medium text-slate-600">Aucun rappel prévu</p>
      <p className="text-xs text-slate-400 mt-1">Vos prochains rappels s'afficheront ici.</p>
    </div>
  )}
  <button 
    onClick={() => setShowRappelModal(true)}
    className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-center border-dashed mt-4 hover:bg-slate-100 hover:border-slate-300 transition-all text-slate-600 hover:text-slate-800"
  >
    <p className="text-sm font-medium">+ Ajouter un rappel</p>
  </button>
  </div>"""

    content = static_reminders_regex.sub(dynamic_reminders, content)

    with open('frontend/src/components/sections/Dashboard.js', 'w', encoding='utf-8') as f:
        f.write(content)

modify_dashboard()
print("Modified Dashboard.js")
