// Aliases 'react-bootstrap' to the Bootstrap components Stash already
// exposes via PluginApi.libraries, instead of bundling a second copy.
const Bootstrap = window.PluginApi.libraries.Bootstrap;

export const Nav = Bootstrap.Nav;
export const Tab = Bootstrap.Tab;

export default Bootstrap;
