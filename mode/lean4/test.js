// CodeMirror, copyright (c) by Marijn Haverbeke and others
// Distributed under an MIT license: https://codemirror.net/LICENSE

(function() {
  var mode = CodeMirror.getMode({tabSize: 4, indentUnit: 2}, "lean4");
  function MT(name) { test.mode(name, mode, Array.prototype.slice.call(arguments, 1)); }

  MT("definition",
     "[keyword def] [def myFunction] [bracket (][variable x] [operator :] [variable Nat][bracket )] [operator :] [variable Nat] [operator :=] [variable x] [operator +] [number 1]");

  // Primes, subscripts, letterlike symbols and dotted names are all part of one identifier
  MT("identifiers",
     "[keyword theorem] [def add_zero'] [bracket (][variable n] [operator :] [variable ℕ][bracket )] [operator :] [variable x₁] [operator =] [variable Nat.succ]",
     "[keyword import] [variable Mathlib.Data.Nat.Basic]");

  MT("guillemetName",
     "[keyword def] [def «weird name»] [operator :=] [number 0]");

  MT("anonymousInstance",
     "[keyword instance] [operator :] [variable Inhabited] [variable Foo] [keyword where] [variable default] [operator :=] [bracket ⟨][number 0][bracket ⟩]");

  MT("binders",
     "[keyword example] [operator :] [keyword ∀] [variable α] [operator :] [builtin Type][operator ,] [variable α] [operator →] [variable α] [operator :=] [keyword fun] [variable a] [variable x] [operator =>] [variable x]",
     "[keyword λ] [variable x] [operator =>] [variable x]");

  MT("comments",
     "[variable x] [comment -- trailing]",
     "[comment /-- Doc /- nested -/ still comment -/] [variable y]");

  MT("multilineComment",
     "[comment /- one]",
     "[comment two -/] [variable z]");

  MT("strings",
     "[string \"plain {braces} here\"] [operator ++] [string \"multi]",
     "[string line\"] [operator ++] [string 'a'] [operator ++] [string '\\n']");

  // Interpolations hold ordinary terms, and may contain strings, braces and comments
  MT("interpolation",
     "[string s!\"hi {][variable x][string }!\"] [operator ++] [string m!\"{][variable y][string }\"]",
     "[keyword println!] [string \"a {][variable f] [string \"b\"] [operator ++] [variable g][string } d\"]",
     "[string s!\"{][bracket {] [variable x] [operator :=] [number 1] [bracket }][string }\"]",
     "[string s!\"{][variable x] [comment /- c -/] [operator +] [number 1][string } z\"]",
     "[string s!\"a \\{ not code} b\"]");

  // `deriving instance Foo for Bar` declares nothing
  MT("derivingInstance",
     "[keyword deriving] [keyword instance] [variable Repr] [keyword for] [variable Point]",
     "[keyword instance] [def instPoint] [operator :] [variable Repr] [variable Point] [operator :=] [atom sorry]");

  MT("syntheticHoles",
     "[keyword by] [variable refine] [operator ?][variable _] [operator ?][variable main]");

  // A run of operator characters must not swallow a comment opener
  MT("gluedComments",
     "[variable x][operator +][comment --note]",
     "[variable y][operator :=][comment /- block -/][number 1]");

  MT("numbers",
     "[number 0x1F] [operator =] [number 31] [operator ∧] [number 1.5e3] [operator =] [number 0b101]",
     // `_` may separate digits anywhere in a run, but has to be followed by another one
     "[number 1_000_000] [number 0xff_ff] [number 1_0.0_1e1_0] [number 1][variable _]",
     "[bracket [[][number 1][operator ..][number 2][bracket ]]]");

  // Tactics are left alone, so these are not keywords even though they read like them
  MT("tacticsAreNotKeywords",
     "[keyword by] [variable simp] [variable at] [variable h] [keyword using] [variable foo]",
     "[variable obtain] [bracket ⟨][variable a][operator ,] [variable b][bracket ⟩] [operator :=] [variable h]");

  MT("commands",
     "[meta #eval] [variable myFunction] [number 5]",
     "[meta @][bracket [[][variable simp][bracket ]]] [keyword lemma] [def foo] [operator :=] [atom sorry]");

  // Array literals: the brackets keep the bracket style so that they still match each other
  MT("arrayLiteral",
     "[keyword def] [def xs] [operator :=] [bracket #[[][number 1][operator ,] [number 2][bracket ]]]");

  MT("brackets",
     "[variable f] [bracket \u27ea][number 1][operator ,] [number 2][bracket \u27eb] [bracket \u27e6][variable x][bracket \u27e7] [bracket \u2039][variable h][bracket \u203a]");

  MT("nameLiterals",
     "[keyword def] [def n] [operator :] [variable Name] [operator :=] [atom `Nat.add]",
     "[variable mkIdent] [atom ``List.map]");

  // Raw strings keep backslashes and embedded quotes, up to a quote closed by as many #'s
  MT("rawStrings",
     "[keyword def] [def re] [operator :=] [string r\"a\\d+\"] [operator ++] [string r#\"say \"hi\"\"#]",
     "[string r\"one]",
     "[string two\"] [operator ++] [string r\"\"]");

  MT("quotations",
     "[keyword macro_rules] [operator |] [meta `][bracket (][variable tactic][operator |] [variable foo][bracket )] [operator =>] [meta `][bracket (][variable skip][bracket )]",
     "[variable mkIdent] [atom `Nat.succ]");

  MT("doNotation",
     "[keyword do] [keyword let] [keyword mut] [variable i] [operator :=] [number 0]",
     "[keyword while] [variable i] [operator <] [number 10] [keyword do] [keyword repeat] [keyword break]",
     "[keyword until] [variable i] [operator ==] [number 0]",
     "[keyword println!] [string \"i = {][variable i][string }\"]");

  MT("declarationModifiers",
     "[keyword nonrec] [keyword partial] [keyword def] [def f] [operator :=] [number 1]",
     "[keyword coinductive] [def Stream'] [keyword where]");
})();
