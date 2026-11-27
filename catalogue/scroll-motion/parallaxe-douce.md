---
id: parallaxe-douce
titre: "Parallaxe douce en CSS"
axe: scroll-motion
niveau: subtil
familles: [html, react, vue, svelte, astro]
ambiances: [editorial, organique, luxe, chaleureux]
dependances: []
poids_js_kb: 0
cout_mobile: faible
reduced_motion: "images et décors restent fixes dans leur cadre"
sans_js: "entièrement CSS ; sans support, image statique légèrement recadrée"
licence: "Pushup"
source: null
---

# Parallaxe douce en CSS

## Résultat visé
- Les grandes images de section glissent légèrement moins vite que la page (± 40 px), ce qui donne de la profondeur.
- Les éléments de décor (formes, taches de couleur, illustrations) peuvent bouger à des vitesses différentes.
- L'image ne sort jamais de son cadre : pas de bord vide qui apparaît.
- Sans support ou en mouvement réduit, l'image est simplement affichée, nette et bien cadrée.

## Quand l'utiliser
- Sites vitrines avec de belles photos plein cadre (restaurant, hôtel, artisan, architecte).
- Pour donner du relief à un décor plat sans toucher à la mise en page.
- Éviter si l'image contient du texte ou un visage cadré serré : le glissement coupe des éléments importants.

## Mise en œuvre
### Vanilla (HTML, Astro, Vue, Svelte)
1. Entourer chaque image d'un cadre `.parallax-frame` (hauteur fixe ou `aspect-ratio`).
2. Ajouter la classe `parallax` sur l'image ou le décor ; régler la profondeur avec `--depth` (40 px par défaut).
3. Coller le CSS dans la feuille globale.

```html
<figure class="parallax-frame">
  <img class="parallax" src="/img/atelier.jpg" alt="L'atelier au petit matin" />
</figure>

<span class="parallax deco" style="--depth: 24px" aria-hidden="true"></span>
```

```css
.parallax-frame {
  overflow: clip;          /* PAS hidden : hidden casserait view() */
  aspect-ratio: 16 / 9;
}
.parallax-frame > img {
  display: block;
  width: 100%;
  height: calc(100% + 2 * var(--depth, 40px));
  margin-top: calc(-1 * var(--depth, 40px)); /* marge statique pour cacher les bords */
  object-fit: cover;
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .parallax {
      animation: pushup-parallax linear both;
      animation-timeline: view();
      animation-range: cover 0% cover 100%;
    }
    @keyframes pushup-parallax {
      from { transform: translateY(calc(-1 * var(--depth, 40px))); }
      to   { transform: translateY(var(--depth, 40px)); }
    }
  }
}
```

### React
- Aucun JavaScript : composant serveur possible, CSS dans `app/globals.css`.
- `next/image` rend un `<img>` : le sélecteur `.parallax-frame > img` s'applique tel quel. Ne pas utiliser le mode `fill` ici (il impose `height: 100%` et annule la marge de recadrage).

```jsx
import Image from "next/image";

export function PhotoAtelier() {
  return (
    <figure className="parallax-frame">
      <Image
        className="parallax"
        src="/img/atelier.jpg"
        alt="L'atelier au petit matin"
        width={1600}
        height={1000}
      />
    </figure>
  );
}
```

## Pièges
- `overflow: hidden` sur le cadre en fait un conteneur de scroll : `view()` ne progresse plus. Toujours `overflow: clip`.
- Oublier la hauteur augmentée de l'image fait apparaître une bande vide en haut ou en bas.
- Rester à ± 40 px max : au-delà, la parallaxe donne le mal de mer et coûte en recadrage d'image.
- Ne pas combiner avec un `transform` déjà présent sur l'image (hover zoom) : l'animation l'écrase. Mettre le hover sur le cadre.
- Pas plus de 4 ou 5 éléments en parallaxe par écran, sinon la page « flotte ».

## Vérification
- Capture : en défilant, l'image glisse dans son cadre sans bord vide visible.
- Mouvement réduit activé : l'image est fixe et correctement cadrée.
- Mobile 390 px : aucun scroll horizontal, image nette.
- Performance : couches composées uniquement (onglet Layers), aucune tâche JS au scroll.
- Console : aucune erreur, aucun avertissement d'image (`next/image` sans dimensions).
