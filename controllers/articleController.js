import ArticleContent from '../models/ArticleContent.js';


export async function createArticle(req, res){
  try {
    if (!req.user || req.user.role !== 'agriofficer') {
      res.status(403).json({
        message: 'Only Agri Officer can publish government articles',
      })
      return 
    }

    const article = new ArticleContent(req.body);
    await article.save();

    res.status(201).json({
      message: 'Government article published successfully',
      article,
    });
  } catch (error) {
    if (error.code === 11000) {
        res.status(400).json({ 
        error: 'An article with this title already exists' 
      })
      return 
    }
    res.status(500).json({ 
        error: 'Failed to publish article' 
    })
  }
};


export const getAllArticles = async (req, res) => {
  try {
    const filter = { status: 'active' };

    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { body: searchRegex },
        { tags: searchRegex },
        { author: searchRegex },
      ];
    }

    const articles = await ArticleContent.find(filter).sort({ publish_date: -1 });
    res.json({ list: articles });

  } catch (err) {
    res.status(500).json({ 
        error: err.message 
    });
  }
};


export async function updateArticle(req, res){
  try {
    if (!req.user || req.user.role !== 'agriofficer') {
      return res.status(403).json({
        message: 'Only Agri Officer can update articles',
      });
    }

    const article = await ArticleContent.findById(req.params.id);
    if (!article) {
      res.status(404).json({ 
        message: 'Article not found' 
      })
      return 
    }

    Object.assign(article, req.body);
    await article.save();

    res.json({
      message: 'Article updated successfully',
      article,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export async function deleteArticle(req, res){
  try {

    if (req.user !== 'admin' && req.user !== 'agriofficer') {
       res.status(403).json({
        message: 'Only admin or agriofficer can delete articles',
      })
      return
    }

    const article = await ArticleContent.findById(req.params.id);
    if (!article) {
      res.status(404).json({ message: 'Article not found' })
      return 
    }

    await article.deleteOne();
    res.json({ message: 'Article deleted successfully' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const incrementArticleViews = async (req, res) => {
  try {
    const article = await ArticleContent.findByIdAndUpdate(
      req.params.id,
      { $inc: { view_count: 1 } },
      { new: true }
    );

    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    res.json(article);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};