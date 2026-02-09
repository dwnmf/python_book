/* global EXAM_BANKS */

const STORAGE_KEY = "python_book_exam_attempts";

const state = {
  exam: null,
  startedAt: null,
  answers: new Map(),
  result: null,
};

const examPanel = document.getElementById("exam-panel");
const examTitle = document.getElementById("exam-title");
const examSubtitle = document.getElementById("exam-subtitle");
const examForm = document.getElementById("exam-form");
const questionsContainer = document.getElementById("questions");
const resultPanel = document.getElementById("result-panel");
const resultSummary = document.getElementById("result-summary");
const resultDetails = document.getElementById("result-details");
const downloadButton = document.getElementById("download-json");
const historyContainer = document.getElementById("history");

function init() {
  const buttons = document.querySelectorAll(".exam-button");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      button.classList.add("active");
      loadExam(button.dataset.examKey);
    });
  });

  examForm.addEventListener("submit", handleSubmit);
  downloadButton.addEventListener("click", downloadResult);
  renderHistory();
}

function loadExam(examKey) {
  const exam = EXAM_BANKS[examKey];
  if (!exam) {
    return;
  }

  state.exam = exam;
  state.startedAt = new Date().toISOString();
  state.answers = new Map();
  state.result = null;

  examTitle.textContent = exam.title;
  examSubtitle.textContent = `${exam.questions.length} вопросов`;
  questionsContainer.innerHTML = "";
  resultPanel.classList.add("hidden");

  const fragment = document.createDocumentFragment();

  exam.questions.forEach((question, index) => {
    const card = document.createElement("article");
    card.className = "question-card";
    card.dataset.questionId = question.id;

    const title = document.createElement("h3");
    title.className = "question-title";
    title.textContent = `${index + 1}. ${question.prompt}`;
    card.appendChild(title);

    const topic = document.createElement("p");
    topic.className = "question-topic";
    topic.textContent = `Тема: ${question.topic}`;
    card.appendChild(topic);

    const optionList = document.createElement("div");
    optionList.className = "option-list";

    question.options.forEach((option, optionIndex) => {
      const label = document.createElement("label");
      label.className = "option";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = question.id;
      input.value = String(optionIndex);
      input.addEventListener("change", () => {
        state.answers.set(question.id, optionIndex);
        card.classList.remove("missing");
      });

      const text = document.createElement("span");
      text.textContent = option;

      label.appendChild(input);
      label.appendChild(text);
      optionList.appendChild(label);
    });

    card.appendChild(optionList);
    fragment.appendChild(card);
  });

  questionsContainer.appendChild(fragment);
  examPanel.classList.remove("hidden");
  examPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function handleSubmit(event) {
  event.preventDefault();

  if (!state.exam) {
    return;
  }

  const unanswered = [];
  state.exam.questions.forEach((question) => {
    if (!state.answers.has(question.id)) {
      unanswered.push(question.id);
    }
  });

  document.querySelectorAll(".question-card").forEach((card) => {
    if (unanswered.includes(card.dataset.questionId)) {
      card.classList.add("missing");
    } else {
      card.classList.remove("missing");
    }
  });

  if (unanswered.length > 0) {
    const firstMissing = document.querySelector(`.question-card[data-question-id="${unanswered[0]}"]`);
    if (firstMissing) {
      firstMissing.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    window.alert(`Ответьте на все вопросы. Осталось: ${unanswered.length}.`);
    return;
  }

  const finishedAt = new Date().toISOString();
  const answers = state.exam.questions.map((question) => {
    const selectedIndex = state.answers.get(question.id);
    return {
      question_id: question.id,
      topic: question.topic,
      selected_option_index: selectedIndex,
      selected_option: question.options[selectedIndex],
      correct_option_index: question.answer,
      correct_option: question.options[question.answer],
      correct: selectedIndex === question.answer,
      explanation: question.explanation,
    };
  });

  const correctAnswers = answers.filter((item) => item.correct).length;
  const totalQuestions = answers.length;
  const scorePercent = Math.round((correctAnswers / totalQuestions) * 100);

  const topicStats = {};
  answers.forEach((item) => {
    if (!topicStats[item.topic]) {
      topicStats[item.topic] = { total: 0, wrong: 0 };
    }
    topicStats[item.topic].total += 1;
    if (!item.correct) {
      topicStats[item.topic].wrong += 1;
    }
  });

  const weakTopics = Object.entries(topicStats)
    .map(([topic, stats]) => {
      const errorRate = stats.wrong / stats.total;
      return {
        topic,
        errors: stats.wrong,
        total: stats.total,
        error_rate: Number(errorRate.toFixed(2)),
      };
    })
    .filter((item) => item.errors > 0)
    .sort((a, b) => b.error_rate - a.error_rate)
    .slice(0, 3);

  const startedAtDate = new Date(state.startedAt);
  const finishedAtDate = new Date(finishedAt);

  state.result = {
    schema_version: "1.0",
    exam_id: state.exam.id,
    exam_title: state.exam.title,
    started_at: state.startedAt,
    finished_at: finishedAt,
    duration_sec: Math.max(1, Math.round((finishedAtDate - startedAtDate) / 1000)),
    total_questions: totalQuestions,
    correct_answers: correctAnswers,
    score_percent: scorePercent,
    weak_topics: weakTopics,
    answers,
  };

  persistResult(state.result);
  renderResult();
  renderHistory();
}

function renderResult() {
  if (!state.result) {
    return;
  }

  resultSummary.innerHTML = "";
  const scoreLine = document.createElement("p");
  scoreLine.className = `stat ${state.result.score_percent >= 80 ? "good" : "bad"}`;
  scoreLine.textContent = `Баллы: ${state.result.correct_answers}/${state.result.total_questions} (${state.result.score_percent}%)`;

  const timeLine = document.createElement("p");
  timeLine.className = "stat";
  timeLine.textContent = `Время: ${state.result.duration_sec} сек.`;

  resultSummary.appendChild(scoreLine);
  resultSummary.appendChild(timeLine);

  resultDetails.innerHTML = "";

  if (state.result.weak_topics.length > 0) {
    const weakTitle = document.createElement("h3");
    weakTitle.textContent = "Слабые темы";
    resultDetails.appendChild(weakTitle);

    const weakList = document.createElement("ul");
    state.result.weak_topics.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.topic}: ошибок ${item.errors} из ${item.total}`;
      weakList.appendChild(li);
    });
    resultDetails.appendChild(weakList);
  }

  const wrongAnswers = state.result.answers.filter((item) => !item.correct);
  if (wrongAnswers.length > 0) {
    const wrongTitle = document.createElement("h3");
    wrongTitle.textContent = "Разбор ошибок";
    resultDetails.appendChild(wrongTitle);

    const wrongList = document.createElement("ol");
    wrongAnswers.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.question_id}: ваш ответ "${item.selected_option}", правильно "${item.correct_option}". ${item.explanation}`;
      wrongList.appendChild(li);
    });
    resultDetails.appendChild(wrongList);
  }

  resultPanel.classList.remove("hidden");
  resultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function persistResult(result) {
  const data = readHistory();
  data.unshift({
    exam_id: result.exam_id,
    exam_title: result.exam_title,
    finished_at: result.finished_at,
    score_percent: result.score_percent,
    correct_answers: result.correct_answers,
    total_questions: result.total_questions,
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data.slice(0, 40)));
}

function readHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function renderHistory() {
  const history = readHistory();

  if (history.length === 0) {
    historyContainer.textContent = "Пока нет попыток.";
    return;
  }

  const table = document.createElement("table");
  table.className = "history-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  ["Дата", "Экзамен", "Результат"].forEach((title) => {
    const th = document.createElement("th");
    th.textContent = title;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  history.forEach((item) => {
    const row = document.createElement("tr");

    const dateCell = document.createElement("td");
    dateCell.textContent = new Date(item.finished_at).toLocaleString();

    const examCell = document.createElement("td");
    examCell.textContent = item.exam_title;

    const scoreCell = document.createElement("td");
    scoreCell.textContent = `${item.correct_answers}/${item.total_questions} (${item.score_percent}%)`;

    row.appendChild(dateCell);
    row.appendChild(examCell);
    row.appendChild(scoreCell);
    tbody.appendChild(row);
  });

  table.appendChild(tbody);

  historyContainer.innerHTML = "";
  historyContainer.appendChild(table);
}

function downloadResult() {
  if (!state.result) {
    window.alert("Сначала завершите экзамен.");
    return;
  }

  const dateStamp = new Date(state.result.finished_at).toISOString().replace(/[T:.]/g, "-").slice(0, 19);
  const fileName = `${state.result.exam_id}-${dateStamp}.json`;
  const payload = JSON.stringify(state.result, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

init();
