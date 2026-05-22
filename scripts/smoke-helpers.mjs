// Smoke server lifecycle, request builders, and assertion helpers.
import { spawn } from "node:child_process";

export function startSmokeServer({ port, env }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const nextCliPath = "node_modules/next/dist/bin/next";
  const readyTimeoutMs = getPositiveInteger(
    process.env.CODESWAP_SMOKE_READY_TIMEOUT_MS,
    60000,
  );
  const server = spawn(process.execPath, [nextCliPath, "start", "-p", String(port)], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";

  server.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });

  server.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  return {
    baseUrl,
    async waitUntilReady() {
      const startedAt = Date.now();
      let lastError;

      while (Date.now() - startedAt < readyTimeoutMs) {
        if (server.exitCode !== null) {
          throw new Error(`next start exited early.\n${output}`);
        }

        try {
          const response = await fetch(baseUrl);

          if (response.status === 200) {
            return;
          }
        } catch (error) {
          lastError = error;
        }

        await delay(250);
      }

      throw new Error(
        `Timed out waiting ${readyTimeoutMs}ms for ${baseUrl}: ${lastError?.message ?? "unknown error"}\n${output}`,
      );
    },
    stop() {
      server.kill("SIGTERM");
    },
  };
}

function getPositiveInteger(value, fallback) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function createSmokeAssertions(baseUrl) {
  async function assertStatus(path, expectedStatus) {
    const response = await fetch(`${baseUrl}${path}`);
    assertSmoke(
      response.status === expectedStatus,
      "status",
      path,
      `expected status ${expectedStatus}`,
      `received ${response.status}`,
    );
  }

  async function assertStatuses(paths, expectedStatus = 200) {
    await Promise.all(paths.map((path) => assertStatus(path, expectedStatus)));
  }

  async function assertJson(path, init, check, expectedStatus = 200) {
    const response = await fetch(`${baseUrl}${path}`, init);
    const json = await response.json();

    assertSmoke(
      response.status === expectedStatus,
      "json",
      path,
      `expected status ${expectedStatus}`,
      `received ${response.status}: ${JSON.stringify(json)}`,
    );

    try {
      check(json);
    } catch (error) {
      throw new Error(formatSmokeFailure("json", path, getErrorMessage(error)));
    }
  }

  async function assertJsonCases(cases) {
    for (const { path, init, check, expectedStatus = 200 } of cases) {
      await assertJson(path, init, check, expectedStatus);
    }
  }

  async function assertUiCases(cases) {
    for (const uiCase of cases) {
      const normalizedHtml = await loadHtml(uiCase.path);

      if (uiCase.includes) {
        assertHtmlIncludes(normalizedHtml, uiCase.path, uiCase.includes);
      }

      for (const [label, href] of uiCase.links ?? []) {
        assertLinkHref(normalizedHtml, uiCase.path, label, href);
      }

      for (const [label, href, disabled] of uiCase.pagination ?? []) {
        assertPaginationLink(normalizedHtml, uiCase.path, label, href, disabled);
      }

      for (const select of uiCase.selects ?? []) {
        assertSelectOptions(
          normalizedHtml,
          uiCase.path,
          select.ariaLabel,
          select.options,
          select.selectedValue,
        );
      }
    }
  }

  async function loadHtml(path) {
    const response = await fetch(`${baseUrl}${path}`);
    const html = await response.text();

    assertSmoke(
      response.status === 200,
      "html",
      path,
      "expected status 200",
      `received ${response.status}`,
    );

    return normalizeHtml(html);
  }

  return {
    assertJson,
    assertJsonCases,
    assertStatuses,
    assertUiCases,
  };
}

export function jsonRequest(body, method = "POST") {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function createFormData(fields) {
  const formData = new FormData();

  fields.forEach((field) => {
    if (Array.isArray(field)) {
      formData.append(field[0], field[1]);
      return;
    }

    formData.append(field.name, field.value, field.fileName);
  });

  return formData;
}

export function createFileFormData(file, fields = []) {
  return createFormData([
    {
      name: file.name ?? "file",
      value: new Blob([file.content], { type: file.type }),
      fileName: file.fileName,
    },
    ...fields,
  ]);
}

function assertHtmlIncludes(normalizedHtml, path, expectedTexts) {
  expectedTexts.forEach((expectedText) => {
    assertSmoke(
      normalizedHtml.includes(expectedText),
      "html",
      path,
      `expected text ${JSON.stringify(expectedText)}`,
    );
  });
}

function assertLinkHref(normalizedHtml, path, label, href) {
  const linkPattern = new RegExp(
    `<a\\b(?=[^>]*href="${escapeRegExp(href)}")[^>]*>\\s*${escapeRegExp(label)}\\s*</a>`,
  );

  assertSmoke(
    linkPattern.test(normalizedHtml),
    "html",
    path,
    `expected link ${JSON.stringify(label)} -> ${JSON.stringify(href)}`,
  );
}

function assertPaginationLink(normalizedHtml, path, label, href, disabled) {
  const linkPattern = new RegExp(
    `<a\\b(?=[^>]*href="${escapeRegExp(href)}")(?=[^>]*aria-disabled="${disabled}")(?=[^>]*class="[^"]*${disabled ? "disabled" : "secondary-action"}[^"]*")[^>]*>\\s*${escapeRegExp(label)}\\s*</a>`,
  );

  assertSmoke(
    linkPattern.test(normalizedHtml),
    "html",
    path,
    `expected pagination link ${JSON.stringify(label)} -> ${JSON.stringify(href)}`,
    `disabled=${disabled}`,
  );
}

function assertSelectOptions(normalizedHtml, path, ariaLabel, expectedOptions, selectedValue) {
  const selectPattern = new RegExp(
    `<select\\b(?=[^>]*aria-label="${escapeRegExp(ariaLabel)}")[^>]*>([\\s\\S]*?)</select>`,
  );
  const selectMatch = normalizedHtml.match(selectPattern);

  assertSmoke(
    selectMatch,
    "html",
    path,
    `expected select ${JSON.stringify(ariaLabel)}`,
  );

  const selectHtml = selectMatch[1];

  expectedOptions.forEach(([value, label]) => {
    const optionPattern = new RegExp(
      `<option\\b(?=[^>]*value="${escapeRegExp(value)}")[^>]*>\\s*${escapeRegExp(label)}\\s*</option>`,
    );

    assertSmoke(
      optionPattern.test(selectHtml),
      "html",
      path,
      `expected option ${JSON.stringify(value)} -> ${JSON.stringify(label)}`,
    );
  });

  const selectedPattern = new RegExp(
    `<option\\b(?=[^>]*value="${escapeRegExp(selectedValue)}")(?=[^>]*selected)[^>]*>`,
  );

  assertSmoke(
    selectedPattern.test(selectHtml),
    "html",
    path,
    `expected selected option ${JSON.stringify(selectedValue)} in ${JSON.stringify(ariaLabel)}`,
  );
}

function normalizeHtml(html) {
  return html.replace(/<!--.*?-->/gs, "").replace(/&amp;/g, "&");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertSmoke(condition, scope, path, expectation, detail) {
  assert(condition, formatSmokeFailure(scope, path, expectation, detail));
}

function formatSmokeFailure(scope, path, expectation, detail) {
  return `[smoke:${scope}] ${path}: ${expectation}${detail ? ` (${detail})` : ""}`;
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
