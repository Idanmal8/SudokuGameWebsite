// Writes puzzles.js: real puzzles from the game's own generator, so a level
// here is the same level as in the app. Each puzzle is 81 characters: a digit
// is given, a letter (a = 1 ... i = 9) is the answer of an empty square.
//
// Run from this repo, with the app's repo beside it:
//   dart --packages=../SudokuGameMobile/.dart_tool/package_config.json tools/make_puzzles.dart
// ignore_for_file: avoid_print
import 'dart:io';

import 'package:sudoku/engine/difficulty.dart';
import 'package:sudoku/engine/generator.dart';
import 'package:sudoku/engine/seed_list.dart';

const perLevel = 60;

void main() {
  final seeds = SeedList.parse(
    File('../SudokuGameMobile/assets/puzzles/seeds_v${Generator.version}.json').readAsStringSync(),
  );
  final out = StringBuffer('// Made by tools/make_puzzles.dart with the game\'s generator v${Generator.version}. Do not edit.\n')
    ..writeln('const puzzles = {');
  for (final d in Difficulty.values) {
    final from = seeds.covers(d) ? seeds[d] : List.generate(2000, (i) => i + 1);
    final lines = <String>[];
    var clues = 0;
    for (final seed in from) {
      if (lines.length == perLevel) break;
      final p = Generator.generate(seed, d);
      if (p.difficulty != d) continue; // the generator's closest miss
      clues += p.givens.clueCount;
      lines.add([
        for (var i = 0; i < 81; i++)
          p.givens.cells[i] != 0 ? '${p.givens.cells[i]}' : String.fromCharCode(96 + p.solution.cells[i]),
      ].join());
    }
    if (lines.length < perLevel || lines.toSet().length != lines.length) throw StateError('${d.name}: ${lines.length}');
    out.writeln("  ${d.name}: `${lines.join(' ')}`.split(' '),");
    print('${d.name}: ${lines.length}, ${(clues / lines.length).toStringAsFixed(1)} clues on average');
  }
  out.writeln('};');
  File('puzzles.js').writeAsStringSync('$out');
}
