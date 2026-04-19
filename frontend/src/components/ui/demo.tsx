import React from 'react';
import ShaderBackground from "./shader-background";

export const DemoOne = () => {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <ShaderBackground />
      <div style={{ background: 'rgba(0,0,0,0.5)', padding: '2rem', borderRadius: '1rem', color: 'white', zIndex: 10 }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Shader Background Demo</h1>
        <p>This is a component displaying the WebGL shader in the background.</p>
      </div>
    </div>
  );
};
