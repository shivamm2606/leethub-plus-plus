import path from 'path';
import CopyPlugin from 'copy-webpack-plugin';
import FileManagerPlugin from 'filemanager-webpack-plugin';
import webpack from 'webpack';
// https://stackoverflow.com/a/62892482/
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const extensionVersion = process.env.npm_package_version;

// Ignore when copying
const ignore = [
  // non-essential
  '**/dist/**',
  '**/.prettierrc',
  '**/.eslintrc',
  '**/.env',
  '**/assets/.DS_Store',
  // Keep the high-resolution source artwork out of packaged extensions.
  '**/assets/logo/leethub-plus-logo-source.png',
  '**/package*',
  '**/webpack*',
  '**/README.md',
  '**/assets/extension', // web store assets
  // webpack compiled files
  '**/scripts/leetcode/**',
  '**/scripts/auth/github-oauth.js',
  '**/scripts/ui/onboarding-page.js',
  '**/scripts/ui/extension-panel.js',
  '**/manifest-chrome.json',
  '**/manifest-firefox.json',
  // ...entries.map((entry) => `**/${entry}.js`),
];

const folderIgnore = ['**/chrome/**', '**/firefox/**', '**/manifest.json'];

const manifestTransform = content => {
  const filteredContent = content
    .toString()
    .split('\n')
    .filter(str => !str.trimStart().startsWith('//'))
    .join('\n');

  const manifestData = JSON.parse(filteredContent);
  manifestData.version = extensionVersion;
  return JSON.stringify(manifestData, null, 2);
};

export default () => {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new Error('BACKEND_URL must be set for this build.');
  }

  return {
    entry: {
      'submission-uploader': path.resolve(
        __dirname,
        'scripts',
        'leetcode',
        'submission-uploader.js'
      ),
      'github-oauth': './scripts/auth/github-oauth.js',
      'onboarding-page': './scripts/ui/onboarding-page.js',
      'extension-panel': './scripts/ui/extension-panel.js',
    },
    watchOptions: {
      ignored: '**/dist/**',
    },
    optimization: {
      minimize: false,
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      publicPath: '/dist/',
      filename: '[name].js',
      clean: true,
    },
    module: {
      rules: [
        {
          test: /\.(test)|(spec)\.js$/,
          use: 'ignore-loader',
        },
      ],
    },
    plugins: [
      new webpack.DefinePlugin({
        __BACKEND_URL__: JSON.stringify(backendUrl),
      }),
      new CopyPlugin({
        patterns: [
          {
            from: './scripts',
            to: './scripts',
            globOptions: {
              ignore,
            },
          },
          {
            from: '*',
            globOptions: {
              gitignore: true,
              ignore,
            },
          },
          {
            from: './manifest-chrome.json',
            to: './manifest.json',
            transform: manifestTransform,
          },
          {
            from: './manifest-chrome.json',
            to: './chrome/manifest.json',
            transform: manifestTransform,
          },
          {
            from: './manifest-firefox.json',
            to: './firefox/manifest.json',
            transform: manifestTransform,
          },
          {
            from: 'assets/**',
            globOptions: {
              ignore: [...ignore, './assets/.DS_Store'],
            },
          },
          {
            from: 'css',
            to: 'css',
            globOptions: {
              ignore,
            },
          },
        ],
      }),
      new FileManagerPlugin({
        events: {
          onEnd: {
            move: [
              {
                source: './dist/github-oauth.js',
                destination: './dist/scripts/auth/github-oauth.js',
              },
              {
                source: './dist/submission-uploader.js',
                destination: './dist/scripts/leetcode/submission-uploader.js',
              },
              {
                source: './dist/onboarding-page.js',
                destination: './dist/scripts/ui/onboarding-page.js',
              },
              {
                source: './dist/extension-panel.js',
                destination: './dist/scripts/ui/extension-panel.js',
              },
            ],
            copy: [
              // Copy everything to chrome and firefox
              {
                source: './dist/**',
                destination: './dist/chrome',
                globOptions: {
                  ignore: folderIgnore,
                },
              },
              {
                source: './dist/**',
                destination: './dist/firefox',
                globOptions: {
                  ignore: folderIgnore,
                },
              },
            ],
          },
        },
      }),
    ],
  };
};
