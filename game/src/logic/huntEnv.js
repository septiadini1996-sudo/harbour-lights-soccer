// huntEnv.js — the one shared bit the staging hunts need from the
// boot: the crowd they erupt and the base seed they scan from.
// main.js sets both once at boot; the hunts read them, never write.



export const huntEnv = { crowd: null, baseSeed: 1 };
