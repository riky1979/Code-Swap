type RuntimeEnv = Record<string, string | undefined>;

export function isProductionDeployment(env: RuntimeEnv = process.env) {
  return env.CODESWAP_DEPLOY_ENV === "production" || env.VERCEL_ENV === "production";
}

export function canUseRuntimeMockFallback(env: RuntimeEnv = process.env) {
  return !isProductionDeployment(env);
}

export function getMissingProductionEnv(
  names: string[],
  env: RuntimeEnv = process.env,
) {
  if (!isProductionDeployment(env)) {
    return [];
  }

  return names.filter((name) => !env[name]?.trim());
}

export function getProductionConfigError(
  feature: string,
  missingEnv: string[],
) {
  return {
    error: "PRODUCTION_CONFIG_MISSING",
    feature,
    missingEnv,
  };
}
