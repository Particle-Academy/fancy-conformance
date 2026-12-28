use fancy_conformance::{cases, fixture_bytes, suites_root};
use fancy_json::parse;

#[test]
fn every_authored_last_word_revision_and_word_file_loads() {
    let suite = "last-word/revisions";
    let rows = cases(suite, None).unwrap();
    let root = suites_root().unwrap();
    let required =
        parse(&std::fs::read_to_string(root.join("scripts/last-word-revisions-ids.json")).unwrap())
            .unwrap();
    let expected: Vec<&str> = required
        .as_array()
        .unwrap()
        .iter()
        .map(|value| value.as_str().unwrap())
        .collect();
    assert_eq!(rows.len(), 18);
    assert_eq!(
        rows.iter().map(|row| row.id()).collect::<Vec<_>>(),
        expected
    );
    let mut files = 0;
    for row in rows {
        assert!(row.raw().get("skip").is_none());
        if let Some(reference) = row.input().get("file") {
            assert!(fixture_bytes(suite, reference, None)
                .unwrap()
                .starts_with(b"PK"));
            files += 1;
        }
    }
    assert_eq!(files, 6);
}
