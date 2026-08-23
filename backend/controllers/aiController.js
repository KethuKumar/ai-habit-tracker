import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import AIInsight from "../models/Allnsight.js";
import { chatCompletion, SYSTEM_PROMPTS } from "../utils/aiService.js";
import { lastNDays, calcStack, todayKey } from "../utils/dateHelpers.js";

const buildWeeklyContext = async (userId) => {
  const habits = await Habit.find({ userId, isArchived: false });
  const days = lastNDays(7);

  const logs = await HabitLog.find({
    userId,
    completedDate: { $gte: days[0], $lte: days[days.length - 1] },
  });

  const perHabit = habits.map((h) => {
    const completed = logs.filter(
      (l) => String(l.habitId) === String(h._id),
    ).length;

    return {
      name: h.name,
      category: h.category,
      frequency: h.frequency,
      completedDays: completed,
      targetDays: h.targetDays,
    };
  });

  return { days, perHabit };
};

export const weeklyReport = async (req, res) => {
  try {
    const ctx = await buildWeeklyContext(req.user._id);
    if (!ctx.perHabit.length) {
      return res.json({
        content:
          "you dont have any active habits yet. create your first habit to start tracking",
      });
    }

    const userMsg = `Here is the user's habit data for the past 7 days (${ctx.days[0]} to ${ctx.days[6]}):\n\n${ctx.perHabit
      .map(
        (h) =>
          `-${h.name} (${h.category} , ${h.frequency}) : completed ${h.completedDays} of the past 7 days, target ${h.targetDays}/weeks`,
      )
      .join("\n")}\n\n Please write the personalised weekly report now.`;

    const { content } = await chatCompletion({
      system: SYSTEM_PROMPTS.weekly,
      user: userMsg,
    });

    await AIInsight.create({
      userId: req.user._id,
      type: "weekly",
      content,
    });

    res.json({ content });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const suggestHabits = async (req, res) => {
  try {
    const { goals, productiveTime, struggles } = req.body;
    const userMsg = `user goals: ${goals || "not provided"}\nMost productive time : ${productiveTime || "not provided"} \n Past struggles: ${struggles || "not provided"} \n\n suggest 3 personalised hanits now. Return JSON only.`;
    // parsing the json response
    const { content } = await chatCompletion({
      system: SYSTEM_PROMPTS.suggestions,
      user: userMsg,
    });

    let suggestions = [];
    try {
      const parsed = JSON.parse(content.replace(/```json|```/g).trim());
      suggestions = parsed.suggestions || [];
    } catch {
      suggestions = [];
    }
    if (!suggestions.length) {
      suggestions = [
        {
          name: "10-minutes morning walk",
          description: "start the day with light movement and fresh air",
          frequency: "daily",
          category: "Fitness",
          icon: "🚶",
          reason: "Low-friction way to build consistency early in the day.",
        },
        {
          name: "Read 5 pages",
          description: "Short daily reading to build a learning routine",
          frequency: "daily",
          category: "Learning",
          icon: "📚",
          reason: "Compounds into significant knowledge over weeks.",
        },
        {
          name: "2 minutes of mindful breathing",
          description: "pause and breathe to reset focus and reduce stress",
          frequency: "daily",
          category: "Mindfulness",
          icon: "🧘",
          reason: "Tiny achor habit that fits any schedule",
        },
      ];
    }

    await AIInsight.create({
      userId: req.user._id,
      type: "suggestion",
      content: JSON.stringify(suggestions),
      meta: { goals, productiveTime, struggles },
    });

    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const recoveryPlan = async (req, res) => {
  try {
    const { habitId } = req.body;
    const habit = await Habit.findOne({
      _id: habitId,
      userId: req.user._id,
    });

    if (!habit) return res.status(404).json({ message: "Habit not found" });

    const logs = await HabitLog.find({
      userId: req.user._id,
      habitId,
    }).sort({ completedDate: -1 });
    const keys = logs.map((l) => l.completedDate);
    const { current, longest } = calcStack(keys);

    const userMsg = `Habit: ${habit.name} (${habit.category}).\nDescription: ${habit.description || "none"}.\Current streak: ${current} days. Longest ever: ${longest} days. the user just broke streak. Write a warm actionable 3-day recovery plan.`;

    const { content } = await chatCompletion({
      system: SYSTEM_PROMPTS.recovery,
      user: userMsg,
    });

    await AIInsight.create({
      userId: req.user._id,
      type: "recovery",
      content,
      meta: { habitId },
    });

    res.json({ content });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const chatAnalysis = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({
        message: "Question is required!",
      });
    }

    const habits = await Habit.find({
      userId: req.user._id,
      isArchived: false,
    });

    const days = lastNDays(30);
    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: days[0], $lte: days[days.length - 1] },
    });

    const context = habits.map((h) => {
      const hLogs = logs.filter((l) => String(l.habitId) === String(h._id));

      const byDow = [0, 0, 0, 0, 0, 0, 0];
      for (const l of hLogs) {
        const dow = new Date(l.completedDate).getDay();
        byDow[dow] += 1;
      }

      return `${h.name} (${h.category}): ${hLogs.length}/30 in the last 30 days; by weekday [Sun, Mon, Tue, Wed, Thu, Fri, Sat]: ${byDow.join(", ")}`;
    });
    const userMsg = `user question: "${question}"\n\nUser data (last 30days):\n${context}\n\nAnswer now`;
    const { content } = await chatCompletion({
      system: SYSTEM_PROMPTS.chat,
      user: userMsg,
    });

    await AIInsight.create({
      userId: req.user._id,
      type: "chat",
      content,
      meta: { question },
    });

    res.json({ content });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const morningMotivation = async (req, res) => {
  try {
    const habits = await Habit.find({
      userId: req.user._id,
      isArchived: false,
    });

    if (!habits.length) {
      return res.json({
        content:
          "Good morning! Add your first habit today and let's get the momentum started",
      });
    }

    const days = lastNDays(30);
    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: days[0], $lte: days[days.length - 1] },
    });

    const ctx = habits.map((h) => {
      const hLogs = logs
      .filter((l) => String(l.habitId) === String(h._id))
      .map((l)=>l.completedDate)
      .sort().reverse();

      const {current} = calcStack(hLogs)
      return `${h.name}: current streak ${current}`
    })
    .join("\n")

    const today = todayKey()
    const todayLogs = logs.filter((l) => l.completedDate === today)
    const done = todayLogs.length;
    const total = habits.length

    const userMsg = `Todays's habits and streaks:\n${ctx}\n\nDone today: ${done}/${total}. Write the morning message now.`

    const {content} = await chatCompletion({
      system: SYSTEM_PROMPTS.morning,
      user:userMsg,
      temperature:0.8
    })

    await AIInsight.create({
      userId: req.user._id,
      type:"morning",
      content,
    })

    res.json({content})
  } catch (error) {
    res.status(500).json({message:error.message})
  }
};
