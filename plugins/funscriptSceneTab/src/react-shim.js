// Aliases the 'react' import to the exact React instance the Stash app
// itself uses (window.PluginApi.React). Bundling a second copy of React
// breaks hooks, so this file must never actually pull in the npm package.
const React = window.PluginApi.React;
export default React;
