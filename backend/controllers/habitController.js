import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";

export const getHabit = async (req, res) => {
  try {
    const { includeArchived } = req.query;
    const filter = {
      userId: req.user._id,
    };
    if (includeArchived !== "true") {
      filter.isArchived = false;
    }
    const habits = await Habit.find(filter).sort({
      order: 1,
      createdAt: -1,
    });

    return res.json(habits);
  } catch (error) {
    return res.status(500).json({
      kkm: "getHabit",
      message: error.message,
    });
  }
};

export const createHabit = async (req, res) => {
  try {
    const { name, description, category, frequency, targetDays, color, icon } =
      req.body;

    if (!name) {
      return res.status(400).json({
        message: "habit name is required",
      });
    }

    const habit = await Habit.create({
      userId: req.user._id,
      name,
      description,
      category,
      frequency,
      targetDays,
      color,
      icon,
    });
    return res.status(201).json(habit);
  } catch (error) {
    return res.status(500).json({
      kkm: "createHabit",
      message: error.message,
    });
  }
};

export const updateHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({
      _id: req.params.id,
      userId: req.user._id, // this will marks user never accidenlty update the other habit
    });

    if (!habit) {
      return res.status(404).json({
        message: "Habit not found!",
      });
    }

    const fields = [
      "name",
      "description",
      "category",
      "frequency",
      "targetDays",
      "color",
      "icon",
      "order",
    ];

    for (const f of fields) {
      if (req.body[f] !== undefined) {
        habit[f] = req.body[f];
      }
    }

    await habit.save();
    return res.status(200).json(habit);
  } catch (error) {
    return res.status(500).json({
      kkm: "updateHabit",
      message: error.message,
    });
  }
};

export const deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!habit) {
      return res.status(404).json({
        message: "Habit not found",
      });
    }

    await HabitLog.deleteMany({
      habitId: habit._id,
      userId: req.user._id,
    });

    return res.json({
      message: "habit is deleted",
    });
  } catch (error) {
    return res.status(500).json({
      kkm: "deleteHabit",
      message: error.message,
    });
  }
};

export const archiveHabit = async (req, res) => {
  try {
    const habit = await Habit.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!habit) {
      return res.status(404).json({
        message: "Habit not found",
      });
    }

    habit.isArchived = !habit.isArchived;
    await habit.save();

    return res.json(habit);
  } catch (error) {
    return res.status(500).json({
      kkm: "archiveHabit",
      message: error.message,
    });
  }
};

export const reorderHabits = async (req, res) => {
  try {
    const { order } = req.body;
    if (!Array.isArray(order)) {
      return res.status(400).json({
        message: "order must be an array",
      });
    }

    await Promise.all(
      order.map((id, idx) =>
        Habit.updateOne(
          { _id: id, userId: req.user._id },
          { $set: { order: idx } },
        ),
      ),
    );
    return res.status(200).json({
      message: "Recorded",
    });
  } catch (error) {
    return res.status(500).json({
      kkm: "recordHabit",
      message: error.message,
    });
  }
};


