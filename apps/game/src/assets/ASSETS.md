# Assets del juego

| Archivo | Qué es | Origen | Licencia |
| --- | --- | --- | --- |
| `alien.glb` | Personaje jugador (alien), resolución 0.5, ~211 KB, ~8.4k triángulos, 35 mallas, clips Idle, Jump, Walk, Wave, Wink, Smile, CrazyFace | Copia de `documentation/alien_res0.5.glb`, generado por `documentation/alien.py` (Blender, `--res 0.5 --export`) a partir de la hoja de referencia `documentation/Pastel Alien Character Reference Sheet.png` | Obra de la persona responsable del proyecto. Sin material de terceros. |
| `alien-low.glb` | Misma pieza, resolución 0.4, para gama baja. Todavía NO se usa (falta decidir cómo elegirla) | Copia de `documentation/alien_res0.4.glb` | Igual que arriba |

Todo lo demás de la escena (edificio, árboles, cajas, textura de asfalto con rayuela, cielo, destellos) se genera en código al arrancar: geometría con color por vértice y texturas dibujadas en canvas. No hay descargas ni imágenes externas.
