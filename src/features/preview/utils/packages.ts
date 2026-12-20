import { z } from "zod";

const name = z.string().max(214).regex(/^(?:@[a-z\d][a-z\d._-]*\/)?[a-z\d][a-z\d._-]*$/i);
const version = z.string().max(128).regex(/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/);
const dependency = z.object({ name, version });
export type Dependency = z.infer<typeof dependency>;

const registry = z.object({ objects: z.array(z.object({ package: z.unknown() })) });
export function searchResults(response: unknown) {
  return registry.parse(response).objects.flatMap(entry => {
    const result = dependency.safeParse(entry.package);
    return result.success ? [result.data] : [];
  });
}

const dependencies = z.record(z.string(), z.string()).optional();
const schema = z.looseObject({ dependencies, devDependencies: dependencies });

export function parseManifest(content: string) {
  try {
    return schema.parse(JSON.parse(content));
  } catch {
    return null;
  }
}

// Build the saved edit from the owner's snapshot, never from files written by a package script.
export function packageChange(manifest: z.infer<typeof schema>, pkg: Dependency, remove: boolean) {
  const packageName = name.parse(pkg.name);
  const next = structuredClone(manifest);
  if (remove) {
    delete next.dependencies?.[packageName];
    delete next.devDependencies?.[packageName];
  } else {
    next.dependencies ??= {};
    next.dependencies[packageName] = version.parse(pkg.version);
  }
  const target = remove ? packageName : `${packageName}@${pkg.version}`;
  return {
    content: JSON.stringify(next, null, 2) + "\n",
    args: [remove ? "uninstall" : "install", "--ignore-scripts", "--no-save", "--no-audit", "--no-fund", "--", target],
  };
}
