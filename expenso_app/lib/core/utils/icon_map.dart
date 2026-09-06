import 'package:flutter/material.dart';

class IconMap {
  static const Map<String, IconData> _map = {
    'restaurant':     Icons.restaurant,
    'directions_car': Icons.directions_car,
    'shopping_bag':   Icons.shopping_bag,
    'local_hospital': Icons.local_hospital,
    'movie':          Icons.movie,
    'electric_bolt':  Icons.electric_bolt,
    'more_horiz':     Icons.more_horiz,
    'home':           Icons.home,
    'school':         Icons.school,
    'flight':         Icons.flight,
    'sports':         Icons.sports,
    'pets':           Icons.pets,
    'fitness_center': Icons.fitness_center,
    'coffee':         Icons.coffee,
    'category':       Icons.category,
  };

  static IconData get(String name) => _map[name] ?? Icons.category;

  static List<String> get allIcons => _map.keys.toList();
}
