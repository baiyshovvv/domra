// The load-bearing frame of the complex, read from the structural sheets (КР: «Д17э-Блок(А)», «Блок(Б)», «пристройка»), metres.
// Axes: x — from axis 1/1 to 9, y — from axis А to Н. In the scene they lie at (X0 - x, Z0 + y); checked against the model:
// the centres of both towers agree to a centimetre. Levels are the project's own (0.000 — the ground floor), LIFT above them.
export const X0=34.25,Z0=-32.08,LIFT=.35;
export const sx=x=>X0-x,sz=y=>Z0+y,sy=e=>e+LIFT;
export const LEVELS=[0,5.1,9.9,...Array.from({length:14},(_,i)=>+(13.5+3.6*i).toFixed(1)),64.8];   // floors 1–17 and the roof
export const PIT=-10.7,RAFT=[-10.6,-8.9],STRIP=[-10.6,-9.6],CELLAR=-4.85;
// Tower A; tower Б is the same frame moved by [dx,dy].
export const TOWER={x:[7.7,14.9,22.1,29.3],y:[0,6.2,13.6,21,27.2]};
export const TOWERS=[{id:'А',dx:0,dy:0},{id:'Б',dx:29.8,dy:37.5}];
export const PODIUM={x:[30.9,37.5,44.7,51.9,59.1],y:[0,6.2,13.6,21,28.8,35.5]};
export const ANNEX={x:[0,6.9],y:[0,6.2,13.6,21,27.2]};   // ramp to the car park, under the ground
export const COLUMN=e=>e<24?.8:.7,BEAM=[.5,.6],SLAB=.16,SHEAR=.4;
// Stiffening walls of a storey: [x1,y1,x2,y2] with openings as gaps (КР-39, КР-40; tower Б: КР-14).
const side=(x,y0,gaps)=>{const out=[];let y=y0;for(const [solid,open] of gaps){out.push([x,y,x,y+solid]);y+=solid+open}return out};
export const SHEAR_WALLS=[
 [7.7,6.2,13,6.2],[7.7,21,13,21],[22.1,6.2,29.3,6.2],[22.1,21,29.3,21],
 ...side(7.7,6.2,[[1.7,1.6],[1.5,1.4],[1.2,0]]),...side(7.7,13.6,[[1.2,1.4],[1.5,1.6],[1.7,0]]),
 ...side(29.3,6.2,[[.8,2],[1.6,1.6],[1.4,0]]),...side(29.3,13.6,[[1.4,1.6],[1.6,2],[.8,0]])];
export const LIFT_SHAFT=[9.2,15.3,14.9,17.85];   // КР-4
// The sheets (КР-1, КР-2) give one pit for the first stage. On the real site (films of the company, December 2026) the towers were dug
// first, each in its own pit, and the ground of the podium between them is whole: machines and steel stand on it. Its pit comes later
// (PODIUM_PIT). foot — the bottom, rim — the upper edge: towards the podium the ground is left with a slope, that side is not on the sheets.
export const PITS=[
 {foot:[[-1.4,-1.5],[30.5,-1.5],[30.5,28.6],[-1.4,28.6]],rim:[[-1.4,-1.5],[32.8,-1.5],[32.8,28.6],[-1.4,28.6]]},
 {foot:[[36.2,36.3],[60.8,36.3],[60.8,65.9],[36.2,65.9]],rim:[[36.2,34],[63.8,34],[63.8,65.9],[36.2,65.9]]}];
export const PODIUM_PIT={foot:[[30.4,-1.5],[60.8,-1.5],[60.8,36.4],[30.4,36.4]],rim:[[30.2,-1.5],[63.8,-1.5],[63.8,36.6],[30.2,36.6]]};
// Bored piles: line [x1,y1,x2,y2], start and end of the drilling on the slider, when they are no longer needed.
export const PILES=[[[-1.7,-1.8,-1.7,28.6],.058,.236],[[-.7,-1.8,30.4,-1.8],.066,.236],[[36.4,66.2,61,66.2],.075,.236],[[30.9,-1.8,61,-1.8],.23,.352]],PILE_FOOT=-12.7;
