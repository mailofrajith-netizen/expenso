class PaginationMeta {
  final int currentPage;
  final int perPage;
  final int total;
  final int lastPage;
  final int? from;
  final int? to;

  const PaginationMeta({
    required this.currentPage,
    required this.perPage,
    required this.total,
    required this.lastPage,
    this.from,
    this.to,
  });

  factory PaginationMeta.fromJson(Map<String, dynamic> json) {
    return PaginationMeta(
      currentPage: json['current_page'] as int? ?? 1,
      perPage:     json['per_page']     as int? ?? 15,
      total:       json['total']        as int? ?? 0,
      lastPage:    json['last_page']    as int? ?? 1,
      from:        json['from']         as int?,
      to:          json['to']           as int?,
    );
  }

  bool get hasNextPage => currentPage < lastPage;
}
