 = Get-Content -Path frontend/src/components/Settings.js -Raw
 =  -replace "{activeTab === 'entreprise' && \(", "{activeTab === 'entreprise' && currentUserRole === 'admin' && ("
 =  -replace "{activeTab === 'export' && \(", "{activeTab === 'export' && currentUserRole === 'admin' && ("
Set-Content -Path frontend/src/components/Settings.js -Value  -Encoding UTF8
