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
  var dottedName = atomicName + "(?:\\." + atomicName + ")*";
  var nameRE = new RegExp("^" + dottedName);
  var nameLiteralRE = new RegExp("^``?" + dottedName);

  var decimals = "[0-9](?:_*[0-9])*";
  var numberRE = new RegExp("^(?:0[xX](?:_*[0-9a-fA-F])+|0[bB](?:_*[01])+|0[oO](?:_*[0-7])+|" +
                            decimals + "(?:\\." + decimals + ")?(?:[eE][+-]?" + decimals + ")?)");
  var charRE = /^'(?:\\(?:x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|.)|[^\\'])'/;
  var hashCommandRE = /^#[A-Za-z_][A-Za-z_0-9]*/;
  var rawStringRE = /^r(#*)"/;
  var bracketRE = /[()[\]{}⟨⟩⟪⟫⟦⟧⦃⦄⁅⁆‹›]/;
  // The lookahead keeps a run of operator characters from swallowing a comment opener,
  // so that `x+--note` still starts a comment at the `--`
  var operatorRE = /^(?:(?!--|\/-)[!$%&*+\-\/<=>?@\\^|~:;,.¬·×←-⇿∀-⋿⨀-⫿∘•▸‣‖])+/;

  function words(str) {
    var obj = {};
    str.split(" ").forEach(function(w) { obj[w] = true; });
    return obj;
  }

  var keywords = words(
    "attribute by calc deriving do else end example export extends for from fun " +
    "have hiding if import in include infix infixl infixr initialize let local macro " +
    "macro_rules match matches module mutual namespace noncomputable nomatch nofun nonrec " +
    "notation omit open partial postfix prefix private protected public rec renaming repeat " +
    "return scoped section set_option show suffices syntax termination_by decreasing_by then " +
    "universe unless unsafe until using variable where while with elab elab_rules " +
    "declare_syntax_cat builtin_initialize try catch finally mut break continue forall exists " +
    "dbg_trace panic! println! unreachable! assert!");
  var definers = words("def theorem lemma abbrev instance structure class inductive coinductive " +
                       "axiom opaque");
  var builtins = words("Type Sort Prop");
  var atoms = words("true false True False sorry admit");
  var symbolKeywords = {"λ": true, "∀": true, "∃": true, "Π": true, "Σ": true};
  // These take an interpolatedStr, so the string that follows them is interpolated as well
  var interpolators = words("s! m! f! println! dbg_trace throwError throwErrorAt panic! reportIssue!");

  // Tokenizers are stacked, because an interpolation can contain a string or a comment
  // which has to hand control back to the string it is nested in
  function pushToken(state, token) {
    state.stack.push(state.tokenize);
    state.tokenize = token;
  }

  function popToken(state) {
    state.tokenize = state.stack.pop() || tokenBase;
  }

  function tokenBase(stream, state) {
    if (stream.eatSpace()) return null;
    var interpolated = state.interpNext;
    state.interpNext = false;

    if (stream.match("--")) {
      stream.skipToEnd();
      return "comment";
    }
    if (stream.match("/-")) {
      state.commentDepth = 1;
      pushToken(state, tokenComment);
      return tokenComment(stream, state);
    }
    if (stream.peek() == '"') {
      stream.next();
      pushToken(state, interpolated ? tokenInterpString : tokenString);
      return state.tokenize(stream, state);
    }
    if (stream.match(charRE)) return "string";
    var raw = stream.match(rawStringRE);
    if (raw) {
      state.rawHashes = raw[1].length;
      pushToken(state, tokenRawString);
      return tokenRawString(stream, state);
    }
    if (stream.match("#[")) return "bracket";
    if (stream.match(hashCommandRE)) return "meta";
    if (stream.match(/^@(?=\[)/)) return "meta";
    if (stream.match(nameLiteralRE)) return "atom";
    // syntax quotation, as in `(tactic| skip)
    if (stream.match(/^``?(?=\()/)) return "meta";
    if (stream.match(numberRE)) return "number";

    var ch = stream.peek();
    if (symbolKeywords[ch]) {
      stream.next();
      return "keyword";
    }

    var name = stream.match(nameRE);
    if (name) {
      var word = name[0], afterDeriving = state.afterDeriving;
      state.afterDeriving = word == "deriving";
      if (word.charAt(word.length - 1) == "!" && stream.peek() == '"') {
        stream.next();
        pushToken(state, tokenInterpString);
        return "string";
      }
      if (interpolators.hasOwnProperty(word)) state.interpNext = true;
      if (definers.hasOwnProperty(word)) {
        // `deriving instance Foo for Bar` declares nothing, so Foo is not a definition name
        state.expectDef = !afterDeriving;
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
    state.afterDeriving = false;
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
          popToken(state);
          break;
        }
      } else {
        stream.next();
      }
    }
    return "comment";
  }

  // Raw strings have no escapes, and end only at a quote followed by as many #'s as opened them
  function tokenRawString(stream, state) {
    var close = '"';
    for (var i = 0; i < state.rawHashes; i++) close += "#";
    while (!stream.eol()) {
      if (stream.match(close)) {
        popToken(state);
        break;
      }
      stream.next();
    }
    return "string";
  }

  function tokenString(stream, state) {
    var ch;
    while ((ch = stream.next()) != null) {
      if (ch == '"') {
        popToken(state);
        break;
      }
      if (ch == "\\") stream.next();
    }
    return "string";
  }

  // In an interpolated string the chunk up to and including a `{` is one atom, the braces
  // hold an ordinary term, and the closing `}` starts the next chunk. `\{` is a literal brace.
  function tokenInterpString(stream, state) {
    var ch;
    while ((ch = stream.next()) != null) {
      if (ch == "\\") {
        stream.next();
      } else if (ch == '"') {
        popToken(state);
        break;
      } else if (ch == "{") {
        pushToken(state, tokenInterpCode(1));
        break;
      }
    }
    return "string";
  }

  function tokenInterpCode(depth) {
    return function(stream, state) {
      var ch = stream.peek();
      if (ch == "}") {
        stream.next();
        if (depth == 1) {
          popToken(state);
          return "string";
        }
        state.tokenize = tokenInterpCode(depth - 1);
        return "bracket";
      }
      if (ch == "{") state.tokenize = tokenInterpCode(depth + 1);
      return tokenBase(stream, state);
    };
  }

  return {
    startState: function() {
      return {tokenize: tokenBase, stack: [], commentDepth: 0, expectDef: false,
              afterDeriving: false, interpNext: false, rawHashes: 0};
    },

    copyState: function(s) {
      return {tokenize: s.tokenize, stack: s.stack.slice(), commentDepth: s.commentDepth,
              expectDef: s.expectDef, afterDeriving: s.afterDeriving,
              interpNext: s.interpNext, rawHashes: s.rawHashes};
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
    closeBrackets: "()[]{}\"⟨⟩⟪⟫⟦⟧"
  };
});

CodeMirror.defineMIME("text/x-lean4", "lean4");
CodeMirror.defineMIME("text/x-lean", "lean4");

});
