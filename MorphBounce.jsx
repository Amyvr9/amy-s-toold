// MorphBounce.jsx
// After Effects 2026 Script
// Morphs 2 selected layers using position/scale/opacity keyframes
// and applies a bounce expression to the resulting animation.
//
// USAGE:
//   1. Select exactly 2 layers in your composition (source → target)
//   2. Run this script via File > Scripts > Run Script File...
//   3. The script will keyframe the morph and add the bounce expression

(function MorphBounce(thisObj) {

    // ─── Bounce Expression ───────────────────────────────────────────────────
    // Applied to Position, Scale, and Opacity after keyframing.
    var BOUNCE_EXPRESSION = [
        "// Bounce Expression",
        "var amp       = 0.06;   // bounce amplitude (fraction of value)",
        "var freq      = 3.5;    // oscillation frequency (Hz)",
        "var decay     = 5.0;    // how fast the bounce dies out",
        "",
        "var n = 0;",
        "if (numKeys > 0) {",
        "  n = nearestKey(time).index;",
        "  if (key(n).time > time) n--;",
        "}",
        "",
        "if (n <= 0) {",
        "  value;",
        "} else {",
        "  var t = time - key(n).time;",
        "  if (n < numKeys) {",
        "    var next = key(n + 1).time;",
        "    var dur  = next - key(n).time;",
        "    // only bounce within the gap between keyframes",
        "    if (time < next) {",
        "      var v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);",
        "      value + v * amp * Math.sin(freq * t * 2 * Math.PI) * Math.exp(-decay * t);",
        "    } else {",
        "      value;",
        "    }",
        "  } else {",
        "    var v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);",
        "    value + v * amp * Math.sin(freq * t * 2 * Math.PI) * Math.exp(-decay * t);",
        "  }",
        "}"
    ].join("\n");

    // ─── Helpers ─────────────────────────────────────────────────────────────

    function addBounceToProperty(prop) {
        if (prop.canSetExpression) {
            prop.expression = BOUNCE_EXPRESSION;
        }
    }

    function alert2(msg) {
        alert("[MorphBounce]\n" + msg);
    }

    // Safely read a property value at a given time (falls back to current value)
    function getValueAt(prop, t) {
        try { return prop.valueAtTime(t, false); }
        catch (e) { return prop.value; }
    }

    // ─── Main Logic ──────────────────────────────────────────────────────────

    function run() {
        var comp = app.project.activeItem;

        if (!(comp && comp instanceof CompItem)) {
            alert2("Please open a composition first.");
            return;
        }

        var sel = comp.selectedLayers;
        if (sel.length !== 2) {
            alert2("Please select exactly 2 layers.\n\nLayer 1 = source (will be animated out)\nLayer 2 = target (will be animated in)");
            return;
        }

        var srcLayer = sel[0];  // first selected  → morphs OUT
        var tgtLayer = sel[1];  // second selected → morphs IN

        // ── Timing ──────────────────────────────────────────────────────────
        var fps      = comp.frameRate;
        var startT   = comp.time;                        // current time = morph start
        var morphDur = 0.6;                              // seconds for the morph
        var endT     = startT + morphDur;

        // Clamp to comp duration
        if (endT > comp.duration) {
            alert2("Not enough room in the composition for the morph.\nMove the playhead earlier.");
            return;
        }

        app.beginUndoGroup("MorphBounce");

        try {
            // ── Snapshot source layer state at startT ──────────────────────
            var srcPos   = getValueAt(srcLayer.property("ADBE Transform Group").property("ADBE Position"), startT);
            var srcScale = getValueAt(srcLayer.property("ADBE Transform Group").property("ADBE Scale"),    startT);
            var srcRot   = getValueAt(srcLayer.property("ADBE Transform Group").property("ADBE Rotate Z"),startT);

            // ── Snapshot target layer state at startT ──────────────────────
            var tgtPos   = getValueAt(tgtLayer.property("ADBE Transform Group").property("ADBE Position"), startT);
            var tgtScale = getValueAt(tgtLayer.property("ADBE Transform Group").property("ADBE Scale"),    startT);
            var tgtRot   = getValueAt(tgtLayer.property("ADBE Transform Group").property("ADBE Rotate Z"),startT);

            // ── References to transform properties ────────────────────────
            var srcXf = srcLayer.property("ADBE Transform Group");
            var tgtXf = tgtLayer.property("ADBE Transform Group");

            // ── SOURCE: keyframe opacity 100 → 0, position/scale toward target ──
            var srcOpProp  = srcXf.property("ADBE Opacity");
            var srcPosProp = srcXf.property("ADBE Position");
            var srcScProp  = srcXf.property("ADBE Scale");
            var srcRotProp = srcXf.property("ADBE Rotate Z");

            srcOpProp.setValueAtTime(startT, 100);
            srcOpProp.setValueAtTime(endT,   0);

            srcPosProp.setValueAtTime(startT, srcPos);
            srcPosProp.setValueAtTime(endT,   tgtPos);   // slide toward target

            srcScProp.setValueAtTime(startT, srcScale);
            srcScProp.setValueAtTime(endT,   [0, 0, 0]); // shrink to nothing

            srcRotProp.setValueAtTime(startT, srcRot);
            srcRotProp.setValueAtTime(endT,   srcRot + 15); // slight spin

            // Easy Ease on source keyframes
            srcOpProp.setInterpolationTypeAtKey(1, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
            srcOpProp.setInterpolationTypeAtKey(2, KeyframeInterpolationType.EASY_EASE);

            srcPosProp.setInterpolationTypeAtKey(1, KeyframeInterpolationType.LINEAR);
            srcPosProp.setInterpolationTypeAtKey(2, KeyframeInterpolationType.EASY_EASE);

            srcScProp.setInterpolationTypeAtKey(1, KeyframeInterpolationType.LINEAR);
            srcScProp.setInterpolationTypeAtKey(2, KeyframeInterpolationType.EASY_EASE);

            // ── TARGET: keyframe opacity 0 → 100, scale from source pos ──
            var tgtOpProp  = tgtXf.property("ADBE Opacity");
            var tgtPosProp = tgtXf.property("ADBE Position");
            var tgtScProp  = tgtXf.property("ADBE Scale");
            var tgtRotProp = tgtXf.property("ADBE Rotate Z");

            tgtOpProp.setValueAtTime(startT, 0);
            tgtOpProp.setValueAtTime(endT,   100);

            tgtPosProp.setValueAtTime(startT, srcPos);  // start at source position
            tgtPosProp.setValueAtTime(endT,   tgtPos);  // arrive at own position

            tgtScProp.setValueAtTime(startT, [0, 0, 0]); // start invisible
            tgtScProp.setValueAtTime(endT,   tgtScale);   // grow to full size

            tgtRotProp.setValueAtTime(startT, tgtRot - 15);
            tgtRotProp.setValueAtTime(endT,   tgtRot);

            // Easy Ease on target keyframes
            tgtOpProp.setInterpolationTypeAtKey(1, KeyframeInterpolationType.LINEAR);
            tgtOpProp.setInterpolationTypeAtKey(2, KeyframeInterpolationType.EASY_EASE);

            tgtPosProp.setInterpolationTypeAtKey(1, KeyframeInterpolationType.LINEAR);
            tgtPosProp.setInterpolationTypeAtKey(2, KeyframeInterpolationType.EASY_EASE);

            tgtScProp.setInterpolationTypeAtKey(1, KeyframeInterpolationType.LINEAR);
            tgtScProp.setInterpolationTypeAtKey(2, KeyframeInterpolationType.EASY_EASE);

            // ── Apply Bounce Expression to target layer ───────────────────
            // (applied to target so the landing feels bouncy)
            addBounceToProperty(tgtPosProp);
            addBounceToProperty(tgtScProp);
            addBounceToProperty(tgtOpProp);

            // ── Move playhead to end of morph ────────────────────────────
            comp.time = endT;

            alert2(
                "Morph + Bounce applied!\n\n" +
                "Source layer : \"" + srcLayer.name + "\" (fades out)\n" +
                "Target layer : \"" + tgtLayer.name + "\" (bounces in)\n\n" +
                "Morph duration: " + morphDur + "s  |  starts at: " + startT.toFixed(2) + "s"
            );

        } catch (err) {
            alert2("Error: " + err.toString() + "\n\nLine: " + err.line);
        }

        app.endUndoGroup();
    }

    // ─── Run ─────────────────────────────────────────────────────────────────
    run();

}(this));
