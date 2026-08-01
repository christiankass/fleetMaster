import re

def modify_app_js():
    with open('frontend/src/App.js', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Import RappelModal
    if "RappelModal" not in content:
        content = content.replace(
            "import {\n  ClientModal,",
            "import {\n  ClientModal,\n  RappelModal,"
        )

    # 2. Add showRappelModal to destructuring
    if "showRappelModal," not in content:
        content = content.replace(
            "showParametresModal,",
            "showParametresModal,\n    showRappelModal,\n    setShowRappelModal,"
        )

    # 3. Add modal component in render
    if "<RappelModal" not in content:
        content = content.replace(
            "<ParametresModal isOpen={showParametresModal} onClose={() => setShowParametresModal(false)} />",
            "<ParametresModal isOpen={showParametresModal} onClose={() => setShowParametresModal(false)} />\n        <RappelModal isOpen={showRappelModal} onClose={() => setShowRappelModal(false)} />"
        )

    with open('frontend/src/App.js', 'w', encoding='utf-8') as f:
        f.write(content)

modify_app_js()
print("Modified App.js")
