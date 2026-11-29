import { dirname, resolve } from 'node:path'
import ts from 'typescript'

const codeExtensions = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']
const inDir = (file, folder) => file.startsWith(folder + '/')
const isPackage = (specifier, name) => specifier === name || specifier.startsWith(name + '/')

function member(node) {
  if (ts.isPropertyAccessExpression(node)) return [node.expression, node.name.text]
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
    return [node.expression, node.argumentExpression.text]
  }
  return []
}

const isProcessModule = (name) => name === 'process' || name === 'node:process'

function isProcess(node, bindings) {
  if (ts.isIdentifier(node)) return bindings.has(node.text)
  if (ts.isParenthesizedExpression(node) || ts.isAwaitExpression(node)) {
    return isProcess(node.expression, bindings)
  }
  if (ts.isCallExpression(node)) {
    const specifier = moduleSpecifier(node)
    return specifier && ts.isStringLiteralLike(specifier) && isProcessModule(specifier.text)
  }
  const [base, property] = member(node)
  return property === 'process' && ts.isIdentifier(base) && base.text === 'globalThis'
}

function processBindings(ast) {
  const bindings = new Set(['process'])
  for (const statement of ast.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteralLike(statement.moduleSpecifier)
        || !isProcessModule(statement.moduleSpecifier.text)) continue

    const clause = statement.importClause
    if (clause?.name) bindings.add(clause.name.text)
    if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
      bindings.add(clause.namedBindings.name.text)
    }
  }
  return bindings
}

function moduleSpecifier(node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier
  if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
    return node.moduleReference.expression
  }
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) return node.argument.literal
  if (ts.isCallExpression(node)) {
    const callee = node.expression
    if (callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === 'require')) {
      return node.arguments[0]
    }
  }
}

function cycleGroups(edges) {
  let nextIndex = 0
  const active = new Set()
  const stack = []
  const indexes = new Map()
  const lowest = new Map()
  const groups = []

  function visit(file) {
    const index = nextIndex++
    indexes.set(file, index)
    lowest.set(file, index)
    active.add(file)
    stack.push(file)
    for (const target of edges.get(file)) {
      if (!edges.has(target)) continue
      if (!indexes.has(target)) {
        visit(target)
        lowest.set(file, Math.min(lowest.get(file), lowest.get(target)))
      } else if (active.has(target)) {
        lowest.set(file, Math.min(lowest.get(file), indexes.get(target)))
      }
    }
    if (lowest.get(file) !== index) return

    const group = []
    let member
    do {
      member = stack.pop()
      active.delete(member)
      group.push(member)
    } while (member !== file)
    if (group.length > 1 || edges.get(file).has(file)) groups.push(group.sort())
  }

  for (const file of edges.keys()) {
    if (!indexes.has(file)) visit(file)
  }
  return groups
}

export function checkArchitecture(platform, root, options, report) {
  const api = resolve(root, 'api')
  const source = resolve(root, platform, 'src')
  const config = resolve(source, 'config')
  const domain = resolve(api, 'src/domain')
  const http = resolve(api, 'src/http')
  const services = resolve(api, 'src/services')
  const repositories = resolve(api, 'src/repositories')
  const integrations = resolve(api, 'src/integrations')
  const files = ts.sys.readDirectory(resolve(root, platform), codeExtensions, ['node_modules', 'dist'])
  const cache = ts.createModuleResolutionCache(root, (path) => path, options)
  const edges = new Map()

  for (const file of files) {
    const fromSource = inDir(file, source)
    const imports = new Set()
    if (fromSource) edges.set(file, imports)
    const content = ts.sys.readFile(file)
    const ast = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true)
    const bindings = platform === 'api' ? processBindings(ast) : undefined
    function isEnvironment(node) {
      if (bindings) return isProcess(node, bindings)
      return ts.isMetaProperty(node) && node.keywordToken === ts.SyntaxKind.ImportKeyword && node.name.text === 'meta'
    }
    const locationOf = (node) => ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1
    const forbiddenEnv = (node) => report('G5', file, `linha ${locationOf(node)}: leia env em src/config/`)

    function visit(node) {
      const specifier = moduleSpecifier(node)
      if (specifier && ts.isStringLiteralLike(specifier)) {
        const name = specifier.text
        const resolved = ts.resolveModuleName(name, file, options, ts.sys, cache).resolvedModule?.resolvedFileName
        const target = resolved || (name.startsWith('.') || name.startsWith('/') ? resolve(dirname(file), name) : '')
        const detail = `linha ${locationOf(specifier)}: ${name}`
        if (target && inDir(target, source)) imports.add(target)
        if (inDir(file, http) && (isPackage(name, '@prisma/client') || inDir(target, repositories))) report('G4', file, detail)
        if (inDir(file, services) && (isPackage(name, 'express') || isPackage(name, 'multer') || inDir(target, http))) report('G6', file, detail)
        if (!inDir(file, integrations) && isPackage(name, 'openai')) report('G7', file, detail)
        if (platform === 'web' && inDir(target, api)) report('G8', file, detail)
        if (inDir(file, domain) && inDir(target, api) && !inDir(target, domain) && !inDir(target, resolve(api, 'node_modules'))) {
          report('G12', file, detail)
        }
        if (platform === 'api' && fromSource && !inDir(file, config) && ts.isImportDeclaration(node)
            && isProcessModule(name)) {
          const bindings = node.importClause?.namedBindings
          if (bindings && ts.isNamedImports(bindings) && bindings.elements.some((item) => (item.propertyName || item.name).text === 'env')) {
            forbiddenEnv(node)
          }
        }
      }
      if (fromSource && !inDir(file, config)) {
        const [base, property] = member(node)
        if (property === 'env' && isEnvironment(base)) forbiddenEnv(node)
        if (ts.isVariableDeclaration(node) && node.initializer && isEnvironment(node.initializer)
            && ts.isObjectBindingPattern(node.name) && node.name.elements.some((item) => (item.propertyName || item.name).getText(ast).replace(/^['"]|['"]$/g, '') === 'env')) {
          forbiddenEnv(node)
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(ast)
  }

  for (const group of cycleGroups(edges)) {
    const description = group.map((file) => file.slice(root.length + 1)).join(', ')
    for (const file of group) report('G9', file, `ciclo entre ${description}`)
  }
}
