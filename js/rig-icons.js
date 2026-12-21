/* Control Freaky - inline SVG RIG icon set.
   Lucide-style 24x24, stroke 2, round caps/joins, currentColor.
   Shared by the live RIG buttons, the Chain Layers suite tile and the
   static right-click context-menu glyphs. */
(function () {
  "use strict";

  var BONE_PATH = 'M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z';
  var KNIFE_PATH = 'M3 19l15-15l3 3l-6 6l2 2a14 14 0 0 1-14 4';
  var KNIFE_GOO = '<g class="cf-knife-goo" filter="url(#cfGoo)">' +
    '<g clip-path="url(#cfKnifeClip)">' +
      '<path d="M4.2 19.1 C4.8 17.9 6.3 17.0 7.9 16.9 C9.2 16.8 10.4 17.5 10.5 18.6 C10.6 19.7 9.9 20.6 8.9 21.1 C7.9 21.6 6.7 21.9 5.7 21.7 C4.7 21.5 4.0 20.5 4.2 19.1 Z"/>' +
      '<path d="M7.9 17.2 C8.4 16.2 9.5 15.5 10.7 15.3 C11.5 15.2 12.0 15.8 11.7 16.5 C11.3 17.2 10.4 17.5 9.8 18.1 C9.2 18.7 8.1 18.1 7.9 17.2 Z"/>' +
      '<path d="M4.5 20.2 C5.1 20.1 5.7 20.4 6.0 20.9 C6.3 21.4 6.2 22.0 5.7 22.2 C5.2 22.4 4.5 22.2 4.2 21.7 C3.9 21.2 4.0 20.5 4.5 20.2 Z"/>' +
    '</g>' +
    '<g transform="translate(4.6 20.7) scale(.9)">' +
      '<path class="cf-knife-goo-drip" d="M0.1 -1.8 C0.45 -1.0 0.72 -0.2 0.86 0.5 C1.0 1.4 1.4 2.0 1.3 2.8 C1.2 3.7 0.6 4.1 -0.15 4.05 C-0.9 4.0 -1.5 3.3 -1.45 2.45 C-1.4 1.65 -0.9 1.0 -0.74 0.25 C-0.55 -0.5 -0.25 -1.1 0.1 -1.8 Z"/>' +
    '</g></g>';

  var ICONS = {
    rigcreate: {
      label: "Create Rig",
      use: "Base: Create Rig - Shift: Duplicate Limb (bone splits into two) - Alt: Remove Rig",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-bone"><g class="cf-rig-bone-dup"><path d="' + BONE_PATH + '"/></g><g class="cf-rig-bone-main"><path d="' + BONE_PATH + '"/></g></g>'
    },
    solverik: {
      label: "Work in IK",
      use: "Centred L-shaped limb with a longer lower limb + large end controller; hover anticipates, springs forward across the diagonal, overshoots, rests, then returns",
      svg: '<g class="cf-rig-ik-scale"><g class="cf-rig-ik-upper"><path stroke-width="2.2" d="M5.8 8.5 5.8 13.7"/><circle class="cf-rig-ik-elbow" cx="5.8" cy="13.7" r="1.6" fill="currentColor" stroke="none"/><g class="cf-rig-ik-fore"><path stroke-width="2.2" d="M5.8 13.7 12.2 13.7"/><circle class="cf-rig-ik-end" cx="15.8" cy="13.7" r="3.6" stroke-width="2.4"/></g></g><circle class="cf-rig-ik-root" cx="5.8" cy="8.5" r="3.2" fill="currentColor" stroke="none"/></g>'
    },
    solverfk: {
      label: "Work in FK",
      use: "Cycle arrows; hover loops rotate, pause, rotate",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-fk"><g class="cf-rig-spin"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></g></g>'
    },
    attachmentpin: {
      label: "Attachment",
      use: "Pushpin - Alt: Remove Attachment",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-pin"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></g>'
    },
    jointpads: {
      label: "Joint Pads",
      use: "Three joint pads - Shift: Align Anchor",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-pads"><circle class="cf-rig-pad cf-rig-pad1" cx="7" cy="7.5" r="2.2" fill="currentColor" stroke="none"/><circle class="cf-rig-pad cf-rig-pad2" cx="17.5" cy="11.5" r="2.2" fill="currentColor" stroke="none"/><circle class="cf-rig-pad cf-rig-pad3" cx="9" cy="17.5" r="2.2" fill="currentColor" stroke="none"/></g>'
    },
    anchoralign: {
      label: "Align Anchor",
      use: "Shift Joint Pads: Align Anchor",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-cross"><g class="cf-rig-cross-ring"><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></g><circle class="cf-rig-cross-dot" cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></g>'
    },
    parent: {
      label: "Parenting",
      use: "Stroller - Alt: Unparent",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-stroller"><g class="cf-rig-stroller"><circle cx="8" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M2 5h2.5l1.632 4.897a6 6 0 0 0 5.693 4.103h2.675a5.5 5.5 0 0 0 0-11h-.5v6"/><path d="M6 9h14"/><path d="M9 17l1-3"/><path d="M16 14l1 3"/></g></g>'
    },
    unparent: {
      label: "Unparent",
      use: "Knife icon - Alt Parenting: Unparent",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-knife"><g class="cf-rig-knife"><path d="' + KNIFE_PATH + '"/>' + KNIFE_GOO + '</g></g>'
    },
    chain: {
      label: "Chain Layers",
      use: "Parenting Shift / Panel 2 Chain Layers tile; chains layers, path points or puppet pins",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-chain"><circle class="cf-rig-chain-node cf-rig-chain-n1" cx="18" cy="5" r="3"/><circle class="cf-rig-chain-node cf-rig-chain-n2" cx="6" cy="12" r="3"/><circle class="cf-rig-chain-node cf-rig-chain-n3" cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></g>'
    },
    replace: {
      label: "Appearance",
      use: "Paintbrush - Ctrl/Cmd: Recolor Controllers (tinted)",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-brush"><g class="cf-rig-brush"><path d="m14.622 17.897-10.68-2.913"/><path d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z"/><path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15"/></g></g>'
    },
    replacepen: {
      label: "Replace Shapes",
      use: "Square front (large) / circle behind (small); hover loop swaps positions with pauses and enlarges the front shape",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-replace-shapes"><g class="cf-rig-shape-circle"><circle class="cf-rig-shape-fill" cx="15.2" cy="9" r="4.2"/></g><g class="cf-rig-shape-square"><rect class="cf-rig-shape-fill" x="4.5" y="9.5" width="9.5" height="9.5" rx="2"/></g><g class="cf-rig-shape-circle cf-rig-shape-circle-top"><circle class="cf-rig-shape-fill" cx="15.2" cy="9" r="4.2"/></g></g>'
    },
    visibility: {
      label: "Controllers",
      use: "Eye - Shift: Tag Controllers - Alt: Untag Controllers",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-eye"><g class="cf-rig-eye"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></g></g>'
    },
    tag: {
      label: "Tag / Untag",
      use: "Shift / Alt Controllers: Tag / Untag Controllers",
      svg: '<g class="cf-rig-glyph cf-rig-glyph-tag"><g class="cf-rig-tag"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".8" fill="currentColor"/></g></g>'
    }
  };

  /* Base icon for each Page 1 RIG button, used by the static context menu
     so modifier-held state never leaks into the menu's base row. */
  var RIG_BASE_ICONS = {
    rigcreate: "rigcreate",
    toik: "solverik",
    tofk: "solverfk",
    attachment: "attachmentpin",
    jointpads: "jointpads",
    parent: "parent",
    replace: "replace",
    tag: "visibility"
  };

  function wrap(kind, inner) {
    return '<svg class="cf-rig-svg cf-rig-svg-' + kind + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + "</svg>";
  }
  function svgFor(kind) {
    var def = ICONS[kind];
    if (!def) return "";
    return wrap(kind, def.svg);
  }

  window.CF_RIG_ICONS = ICONS;
  window.CF_RIG_BASE_ICONS = RIG_BASE_ICONS;
  window.CF_RIG_SVG = svgFor;
  window.CF_RIG_SVG_FROM = wrap;
  window.CF_KNIFE_GOO = KNIFE_GOO;
})();
