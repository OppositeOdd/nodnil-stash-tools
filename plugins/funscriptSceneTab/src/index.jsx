import React from 'react';
import { Nav, Tab } from 'react-bootstrap';
import FunscriptPanel from './FunscriptPanel.jsx';

console.log('[FunscriptSceneTab] Loading plugin v0.3.0');

function waitForFunUtil(callback, maxRetries = 100) {
  let retries = 0;
  const interval = setInterval(() => {
    if (typeof window.FunUtil !== 'undefined' && window.FunUtil.waitForStashLibrary) {
      clearInterval(interval);
      window.FunUtil.waitForStashLibrary(callback);
    } else if (++retries >= maxRetries) {
      clearInterval(interval);
      console.error(
        '[FunscriptSceneTab] Failed to load FunUtil dependency after ' + maxRetries * 100 + 'ms'
      );
    }
  }, 100);
}

function init() {
  // IMPORTANT: before() handlers on the same seam are chained - each one's
  // return value becomes the *entire* props/args passed to the next
  // registered handler (see patch.tsx's before-loop). Returning a bare
  // { children } object here would strip `scene` (and anything else) from
  // props before other plugins patching the same seam (e.g.
  // StashInteractiveTools, which reads props.scene.interactive) ever see it.
  // Always spread the original props through.
  PluginApi.patch.before('ScenePage.Tabs', (props) => [
    {
      ...props,
      children: (
        <>
          {props.children}
          <Nav.Item>
            <Nav.Link eventKey="scene-funscripts-panel">Funscripts</Nav.Link>
          </Nav.Item>
        </>
      ),
    },
  ]);

  PluginApi.patch.before('ScenePage.TabContent', (props) => [
    {
      ...props,
      children: (
        <>
          {props.children}
          <Tab.Pane eventKey="scene-funscripts-panel" mountOnEnter>
            <FunscriptPanel scene={props.scene} />
          </Tab.Pane>
        </>
      ),
    },
  ]);

  console.log('[FunscriptSceneTab] ✓ Registered ScenePage.Tabs / ScenePage.TabContent patches');
}

waitForFunUtil(init);
