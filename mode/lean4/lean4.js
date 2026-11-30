// CodeMirror, copyright (c) by Marijn Haverbeke and others
// Distributed under an MIT license: https://codemirror.net/LICENSE
// Lean 4 mode for CodeMirror

(function(mod) {
  if (typeof exports == "object" && typeof module == "object") // CommonJS
    mod(require("../../lib/codemirror"));
  else if (typeof define == "function" && define.amd) // AMD
    define(["../../lib/codemirror"], mod);
  else // Plain browser env
    mod(CodeMirror);
})(function(CodeMirror) {
"use strict";

CodeMirror.defineMode("lean4", function() {

  // Lean's isLetterLike: Greek (minus λ, Π, Σ), Coptic, polytonic Greek, the letterlike block and
  // the mathematical alphanumerics (which sit outside the BMP, hence the surrogate pair)
  var letterLike = "α-κμ-ωΑ-ΟΡ΢Τ-Ωϊ-ϻἀ-῾℀-⅏";
  var subscripts = "₀-₉ₐ-ₜᵢ-ᵪ";
  var identStart = "(?:[A-Za-z_" + letterLike + "]|\\ud835[\\udc9c-\\udd9f])";
  var identRest = "(?:[A-Za-z_0-9'!?" + letterLike + subscripts + "]|\\ud835[\\udc9c-\\udd9f])";
  var atomicName = "(?:" + identStart + identRest + "*|«[^»]*»)";
  var nameRE = new RegExp("^" + atomicName + "(?:\\." + atomicName + ")*");

  var numberRE = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|[0-9][0-9_]*(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/;
  var charRE = /^'(?:\\(?:x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|.)|[^\\'])'/;
  var hashCommandRE = /^#[A-Za-z_][A-Za-z_0-9]*/;
  var bracketRE = /[()[\]{}⟨⟩⦃⦄⁅⁆]/;
  var operatorRE = /^[!$%&*+\-\/<=>@\\^|~:;,.¬·×←-⇿∀-⋿⨀-⫿∘•▸‣‖]+/;

  function words(str) {
    var obj = {};
    str.split(" ").forEach(function(w) { obj[w] = true; });
    return obj;
  }

  var keywords = words(
    "abbrev attribute axiom by calc class deriving do else end example export extends for from fun " +
    "have if import in include inductive infix infixl infixr initialize instance let local macro " +
    "macro_rules match mutual namespace noncomputable nomatch nofun notation obtain omit opaque open " +
    "partial postfix prefix private protected public return scoped section set_option show structure " +
    "suffices syntax termination_by decreasing_by then theorem lemma universe unless unsafe variable " +
    "where with elab elab_rules declare_syntax_cat builtin_initialize try catch finally mut break " +
    "continue at deriving_instance");
  var definers = words("def theorem lemma abbrev instance structure class inductive axiom opaque");
  var builtins = words("Type Sort Prop");
  var atoms = words("true false True False sorry admit");
  var symbolKeywords = {"λ": true, "∀": true, "∃": true, "Π": true, "Σ": true};

  function tokenBase(stream, state) {
    if (stream.eatSpace()) return null;

    if (stream.match("--")) {
      stream.skipToEnd();
      return "comment";
    }
    if (stream.match("/-")) {
      state.commentDepth = 1;
      state.tokenize = tokenComment;
      return tokenComment(stream, state);
    }
    if (stream.peek() == '"') {
      stream.next();
      state.tokenize = tokenString;
      return tokenString(stream, state);
    }
    if (stream.match(charRE)) return "string";
    if (stream.match(hashCommandRE)) return "meta";
    if (stream.match("@[")) return "meta";
    if (stream.match(numberRE)) return "number";

    var ch = stream.peek();
    if (symbolKeywords[ch]) {
      stream.next();
      return "keyword";
    }

    var name = stream.match(nameRE);
    if (name) {
      var word = name[0];
      if (definers.hasOwnProperty(word)) {
        state.expectDef = true;
        return "keyword";
      }
      if (keywords.hasOwnProperty(word)) return "keyword";
      if (builtins.hasOwnProperty(word)) return "builtin";
      if (atoms.hasOwnProperty(word)) return "atom";
      if (state.expectDef) {
        state.expectDef = false;
        return "def";
      }
      return "variable";
    }

    state.expectDef = false;
    if (bracketRE.test(ch)) {
      stream.next();
      return "bracket";
    }
    if (stream.match(operatorRE)) return "operator";

    stream.next();
    return null;
  }

  // Lean's block comments nest
  function tokenComment(stream, state) {
    while (!stream.eol()) {
      if (stream.match("/-")) {
        state.commentDepth++;
      } else if (stream.match("-/")) {
        state.commentDepth--;
        if (state.commentDepth == 0) {
          state.tokenize = tokenBase;
          break;
        }
      } else {
        stream.next();
      }
    }
    return "comment";
  }

  function tokenString(stream, state) {
    var ch;
    while ((ch = stream.next()) != null) {
      if (ch == '"') {
        state.tokenize = tokenBase;
        break;
      }
      if (ch == "\\") stream.next();
    }
    return "string";
  }

  return {
    startState: function() {
      return {tokenize: tokenBase, commentDepth: 0, expectDef: false};
    },

    copyState: function(s) {
      return {tokenize: s.tokenize, commentDepth: s.commentDepth, expectDef: s.expectDef};
    },

    token: function(stream, state) {
      return state.tokenize(stream, state);
    },

    indent: function() {
      return CodeMirror.Pass;
    },

    lineComment: "--",
    blockCommentStart: "/-",
    blockCommentEnd: "-/",
    closeBrackets: "()[]{}\"⟨⟩"
  };
});

CodeMirror.defineMIME("text/x-lean4", "lean4");
CodeMirror.defineMIME("text/x-lean", "lean4");

});
