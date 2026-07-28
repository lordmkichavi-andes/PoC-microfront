import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { execSync } from 'child_process';

/**
 * MCP server que ejecuta comandos en WSL (Windows Subsystem for Linux)
 * para instalar Podman, construir imágenes y desplegar la aplicación.
 */
const server = new Server(
  { name: 'mcp-wsl-podman', version: '1.0.0' },
  { capabilities: { tools: {} } },
);

/** Ejecuta un comando dentro de WSL y devuelve stdout. */
function wsl(cmd) {
  try {
    const out = execSync(`wsl.exe -- ${cmd}`, {
      encoding: 'utf-8',
      timeout: 300_000, // 5 min
      windowsHide: true,
    });
    return { success: true, stdout: out.trim() };
  } catch (err) {
    return {
      success: false,
      stdout: err.stdout?.trim() ?? '',
      stderr: err.stderr?.trim() ?? err.message,
    };
  }
}

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'wsl-exec',
      description: 'Ejecuta cualquier comando en WSL (bash).',
      inputSchema: {
        type: 'object',
        properties: {
          command: {
            type: 'string',
            description: 'Comando bash a ejecutar en WSL',
          },
        },
        required: ['command'],
      },
    },
    {
      name: 'podman-status',
      description: 'Verifica si Podman está instalado en WSL.',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'podman-install',
      description: 'Instala Podman en WSL (Ubuntu/Debian).',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'podman-build',
      description: 'Construye las imágenes Docker/Podman con compose.',
      inputSchema: {
        type: 'object',
        properties: {
          arch: {
            type: 'string',
            description: 'Arquitectura de build (amd64, arm64)',
            default: 'amd64',
          },
        },
      },
    },
    {
      name: 'podman-deploy',
      description:
        'Despliega la aplicación completa con podman-compose (build + up).',
      inputSchema: {
        type: 'object',
        properties: {
          arch: {
            type: 'string',
            description: 'Arquitectura de build (amd64, arm64)',
            default: 'amd64',
          },
        },
      },
    },
    {
      name: 'podman-logs',
      description: 'Muestra los logs de un contenedor.',
      inputSchema: {
        type: 'object',
        properties: {
          service: {
            type: 'string',
            description:
              'Nombre del servicio (shell, mf-cuentas, mf-gestion, o vacío para todos)',
          },
          lines: {
            type: 'number',
            description: 'Cantidad de líneas (default: 50)',
            default: 50,
          },
        },
      },
    },
    {
      name: 'podman-stop',
      description: 'Detiene y elimina los contenedores del despliegue.',
      inputSchema: { type: 'object', properties: {} },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'wsl-exec': {
      const result = wsl(args.command);
      return {
        content: [
          {
            type: 'text',
            text: result.success
              ? result.stdout
              : `ERROR:\n${result.stderr}\n${result.stdout}`,
          },
        ],
        isError: !result.success,
      };
    }

    case 'podman-status': {
      const r = wsl('podman --version');
      if (!r.success) {
        return {
          content: [{ type: 'text', text: '❌ Podman no está instalado en WSL.' }],
          isError: true,
        };
      }
      const info = wsl('podman info --format "{{.Version}}"');
      return {
        content: [
          {
            type: 'text',
            text: [
              `✅ Podman instalado`,
              `   Versión: ${r.stdout}`,
              info.success ? `   Info: ${info.stdout}` : '',
              '',
              '📦 Contenedores activos:',
              wsl('podman ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"')
                .stdout,
            ].join('\n'),
          },
        ],
      };
    }

    case 'podman-install': {
      const steps = [
        'apt-get update -qq',
        'apt-get install -y -qq podman podman-compose',
      ];
      for (const step of steps) {
        const r = wsl(`sudo ${step}`);
        if (!r.success) {
          return {
            content: [
              {
                type: 'text',
                text: `❌ Error instalando Podman:\n${r.stderr}`,
              },
            ],
            isError: true,
          };
        }
      }
      return {
        content: [
          { type: 'text', text: '✅ Podman instalado correctamente en WSL.' },
        ],
      };
    }

    case 'podman-build': {
      const arch = args?.arch ?? 'amd64';
      const projectRoot =
        '/mnt/c/Users/Julian/Documents/courses/native-federation/PoC-microfront';
      const r = wsl(
        `cd ${projectRoot} && podman-compose build --build-arg ARCH=${arch}`,
      );
      return {
        content: [
          {
            type: 'text',
            text: r.success
              ? `✅ Imágenes construidas correctamente (${arch})\n${r.stdout}`
              : `❌ Error de build:\n${r.stderr}\n${r.stdout}`,
          },
        ],
        isError: !r.success,
      };
    }

    case 'podman-deploy': {
      const arch = args?.arch ?? 'amd64';
      const projectRoot =
        '/mnt/c/Users/Julian/Documents/courses/native-federation/PoC-microfront';

      const build = wsl(
        `cd ${projectRoot} && podman-compose build --build-arg ARCH=${arch}`,
      );
      if (!build.success) {
        return {
          content: [
            {
              type: 'text',
              text: `❌ Error de build:\n${build.stderr}`,
            },
          ],
          isError: true,
        };
      }

      const up = wsl(`cd ${projectRoot} && podman-compose up -d`);
      return {
        content: [
          {
            type: 'text',
            text: up.success
              ? `✅ Despliegue completado\n${up.stdout}`
              : `❌ Error al levantar contenedores:\n${up.stderr}`,
          },
        ],
        isError: !up.success,
      };
    }

    case 'podman-logs': {
      const service = args?.service ?? '';
      const lines = args?.lines ?? 50;
      const cmd = service
        ? `podman-compose logs --tail=${lines} ${service}`
        : `podman-compose logs --tail=${lines}`;
      const projectRoot =
        '/mnt/c/Users/Julian/Documents/courses/native-federation/PoC-microfront';
      const r = wsl(`cd ${projectRoot} && ${cmd}`);
      return {
        content: [
          {
            type: 'text',
            text: r.success ? r.stdout : `ERROR:\n${r.stderr}`,
          },
        ],
        isError: !r.success,
      };
    }

    case 'podman-stop': {
      const projectRoot =
        '/mnt/c/Users/Julian/Documents/courses/native-federation/PoC-microfront';
      const r = wsl(`cd ${projectRoot} && podman-compose down`);
      return {
        content: [
          {
            type: 'text',
            text: r.success
              ? `✅ Contenedores detenidos\n${r.stdout}`
              : `ERROR:\n${r.stderr}`,
          },
        ],
        isError: !r.success,
      };
    }

    default:
      return {
        content: [{ type: 'text', text: `Herramienta desconocida: ${name}` }],
        isError: true,
      };
  }
});

// Arrancar con transporte stdio
const transport = new StdioServerTransport();
await server.connect(transport);
