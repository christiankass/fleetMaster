import os
import re

filepath = 'frontend/src/components/sections/Dashboard.js'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Make stat cards premium
# Replace "bg-white rounded-lg shadow p-6" with "bg-white rounded-2xl shadow-sm border border-slate-100 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
content = content.replace('bg-white rounded-lg shadow p-6', 'bg-white rounded-2xl shadow-sm border border-slate-100 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md')

# Same for other generic cards in dashboard
content = content.replace('bg-white rounded-lg shadow', 'bg-white rounded-2xl shadow-sm border border-slate-100')

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated Dashboard.js styling")
