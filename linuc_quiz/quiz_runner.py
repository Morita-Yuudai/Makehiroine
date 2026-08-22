#!/usr/bin/env python3
"""LinuC対策 3択クイズ練習スクリプト。

linuc_quiz_data.json を読み込み、メイン問題(3択)を出題する。
正誤に関わらず、出題後にそのメイン問題の誤選択肢をテーマにした
サブ問題(3択)を続けて出題し、理解を深める。
"""
import argparse
import json
import random
import sys
from pathlib import Path

DEFAULT_DATA_FILE = Path(__file__).resolve().parent / "linuc_quiz_data.json"


def load_questions(path: Path) -> list:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def parse_answer(raw: str, choices: list) -> set:
    """ユーザー入力(例: 'A' や 'A,C' や 'AC')をラベルの集合に変換する。"""
    raw = raw.strip().upper().replace(" ", "")
    raw = raw.replace(",", "").replace("/", "")
    valid_labels = {c["label"] for c in choices}
    return {ch for ch in raw if ch in valid_labels}


def prompt_answer(choices: list, allow_multiple: bool) -> set:
    hint = "複数選択可(例: A,C)" if allow_multiple else "1つ選択(例: A)"
    while True:
        raw = input(f"回答を入力してください [{hint} / q=終了]: ")
        if raw.strip().lower() == "q":
            print("\nクイズを中断しました。お疲れ様でした。")
            sys.exit(0)
        answer = parse_answer(raw, choices)
        if not answer:
            print("有効な選択肢(A/B/C)を入力してください。")
            continue
        if not allow_multiple and len(answer) > 1:
            print("この問題は1つだけ選択してください。")
            continue
        return answer


def print_question(question_text: str, choices: list) -> None:
    print(f"\n{question_text}")
    for c in choices:
        print(f"  {c['label']}. {c['text']}")


def ask(question_text: str, choices: list, correct_answers: list, explanation: str) -> bool:
    allow_multiple = len(correct_answers) > 1
    print_question(question_text, choices)
    user_answer = prompt_answer(choices, allow_multiple)
    correct_set = set(correct_answers)
    is_correct = user_answer == correct_set

    if is_correct:
        print("\n[正解]")
    else:
        correct_str = ", ".join(sorted(correct_set))
        print(f"\n[不正解] 正解は {correct_str} でした。")
    print(f"解説: {explanation}")
    return is_correct


class Stats:
    def __init__(self):
        self.main_total = 0
        self.main_correct = 0
        self.sub_total = 0
        self.sub_correct = 0

    def record_main(self, correct: bool) -> None:
        self.main_total += 1
        self.main_correct += int(correct)

    def record_sub(self, correct: bool) -> None:
        self.sub_total += 1
        self.sub_correct += int(correct)

    def print_summary(self) -> None:
        print("\n" + "=" * 50)
        print("結果サマリー")
        print("=" * 50)
        if self.main_total:
            rate = self.main_correct / self.main_total * 100
            print(f"メイン問題: {self.main_correct} / {self.main_total} 正解 ({rate:.1f}%)")
        if self.sub_total:
            rate = self.sub_correct / self.sub_total * 100
            print(f"サブ問題　: {self.sub_correct} / {self.sub_total} 正解 ({rate:.1f}%)")


def run_quiz(questions: list, shuffle: bool, stats: Stats) -> None:
    order = list(questions)
    if shuffle:
        random.shuffle(order)

    for i, q in enumerate(order, start=1):
        print("\n" + "-" * 50)
        print(f"第{i}問 / 全{len(order)}問  [テーマ: {q['theme']}]")
        main_correct = ask(q["question"], q["choices"], q["correct_answers"], q["explanation"])
        stats.record_main(main_correct)

        sub_questions = q.get("sub_questions", [])
        if sub_questions:
            print("\n--- ここから誤選択肢の理解度チェック(サブ問題) ---")
            for j, sub in enumerate(sub_questions, start=1):
                print(f"\n[サブ問題 {j}/{len(sub_questions)}] 対象の誤選択肢: 「{sub['target_wrong_choice']}」")
                sub_correct = ask(
                    sub["question"], sub["choices"], sub["correct_answers"], sub["explanation"]
                )
                stats.record_sub(sub_correct)


def select_themes(questions: list, keyword: str) -> list:
    filtered = [q for q in questions if keyword in q["theme"]]
    return filtered


def main() -> None:
    parser = argparse.ArgumentParser(description="LinuC対策 3択クイズ練習スクリプト")
    parser.add_argument(
        "-f", "--file", type=Path, default=DEFAULT_DATA_FILE,
        help="クイズデータのJSONファイルパス (既定: linuc_quiz_data.json)",
    )
    parser.add_argument(
        "-t", "--theme", type=str, default=None,
        help="出題するテーマを部分一致で絞り込む (例: 'SELinux')",
    )
    parser.add_argument(
        "-n", "--num", type=int, default=None,
        help="出題するメイン問題数を指定する (省略時は全問)",
    )
    parser.add_argument(
        "--shuffle", action="store_true", help="問題の出題順をランダムにする",
    )
    args = parser.parse_args()

    if not args.file.exists():
        print(f"データファイルが見つかりません: {args.file}")
        sys.exit(1)

    questions = load_questions(args.file)

    if args.theme:
        questions = select_themes(questions, args.theme)
        if not questions:
            print(f"テーマ '{args.theme}' に一致する問題が見つかりませんでした。")
            sys.exit(1)

    if args.shuffle:
        random.shuffle(questions)

    if args.num is not None:
        questions = questions[: args.num]

    print("=" * 50)
    print("LinuC対策 3択クイズ練習")
    print("=" * 50)
    print(f"出題数: {len(questions)}問 (誤選択肢のサブ問題を含む)")
    print("回答はA/B/Cを入力してください。複数正解の問題は 'A,C' のように入力できます。")
    print("途中で終了する場合は 'q' を入力してください。")

    stats = Stats()
    try:
        run_quiz(questions, shuffle=False, stats=stats)
    except (KeyboardInterrupt, EOFError):
        print("\n\nクイズを中断しました。")

    stats.print_summary()


if __name__ == "__main__":
    main()
