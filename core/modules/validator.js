export function validateModuleJson(json) {
  const errors = []

  if (!json || typeof json !== 'object') {
    return { valid: false, errors: ['module.json deve ser um objeto válido'] }
  }

  // id: obrigatório, apenas a-z0-9-
  if (!json.id) {
    errors.push('Campo "id" é obrigatório')
  } else if (!/^[a-z0-9-]+$/.test(json.id)) {
    errors.push('Campo "id" deve conter apenas letras minúsculas, números e hífens')
  }

  // name: obrigatório
  if (!json.name) errors.push('Campo "name" é obrigatório')

  // version: obrigatório, semver X.Y.Z
  if (!json.version) {
    errors.push('Campo "version" é obrigatório')
  } else if (!/^\d+\.\d+\.\d+/.test(json.version)) {
    errors.push('Campo "version" deve estar no formato semver (X.Y.Z)')
  }

  // author: obrigatório
  if (!json.author) errors.push('Campo "author" é obrigatório')

  // minCoreVersion: opcional mas se presente deve ser semver
  if (json.minCoreVersion && !/^\d+\.\d+\.\d+/.test(json.minCoreVersion)) {
    errors.push('Campo "minCoreVersion" deve estar no formato semver (X.Y.Z)')
  }

  // permissions: se presente, array de strings no formato x:y:z
  if (json.permissions !== undefined) {
    if (!Array.isArray(json.permissions)) {
      errors.push('Campo "permissions" deve ser um array')
    } else {
      json.permissions.forEach((p, i) => {
        if (typeof p !== 'string' || !/^[^:]+:[^:]+:[^:]+$/.test(p)) {
          errors.push(`permissions[${i}] deve estar no formato "moduleId:recurso:ação"`)
        }
      })
    }
  }

  // menuItems: se presente, array com path começando com /
  if (json.menuItems !== undefined) {
    if (!Array.isArray(json.menuItems)) {
      errors.push('Campo "menuItems" deve ser um array')
    } else {
      json.menuItems.forEach((item, i) => {
        if (!item.path || !item.path.startsWith('/')) {
          errors.push(`menuItems[${i}].path deve começar com "/"`)
        }
      })
    }
  }

  return errors.length === 0 ? { valid: true } : { valid: false, errors }
}
