export const PERMISSIONS = {
  admin: ['*'],
  comptable: ['paie.read', 'paie.write', 'folios.read', 'folios.write', 'rapports.read'],
  rh: ['agents.read', 'agents.write', 'conges.read', 'conges.write', 'absences.read'],
  auditeur: ['paie.read', 'rapports.read', 'audit.read'],
  salarie: ['paie.own', 'conges.own', 'documents.own'],
  inspecteur: ['paie.read', 'rapports.read', 'portail_decisionnel.read'],
  manager: ['agents.read', 'conges.read', 'conges.approve', 'absences.read'],
  tresorerie: ['paie.read', 'virements.read', 'virements.write', 'etats_comptables.read']
};

export const hasPermission = (role: keyof typeof PERMISSIONS, permission: string) => {
  const rolePerms = PERMISSIONS[role] || [];
  return rolePerms.includes('*') || rolePerms.includes(permission);
};
