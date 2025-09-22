import ArticleContent from '../models/articleContent.js';

export async function createArticle(req, res){
  try {
    if (req.user  == 'agriOfficer') {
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


export async function getAllArticles(req, res){
  try {
    const articles = await ArticleContent
      .find({ status: 'active' })
      .sort({ publish_date: -1 });
    
    res.json({ 
      list: articles 
    });

  } catch (err) {
    res.status(500).json({ 
      error: err.message 
    });
  }
};

export async function searchArticles(req, res){
  try {
    const { name } = req.params;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ 
        message: 'Search term is required' 
      });
    }

    const searchRegex = new RegExp(search, 'i');
    
    const articles = await ArticleContent
      .find({
        status: 'active',
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { body: searchRegex },
          { tags: searchRegex },
          { author: searchRegex },
        ]
      })
      .sort({ publish_date: -1 });

    res.json({ 
      list: articles,
      searchTerm: name,
      resultsCount: articles.length
    });
  } catch (err) {
    res.status(500).json({ 
      error: err.message 
    });
  }
};


export async function updateArticle(req, res){
  try {
    if ( req.user.role !== 'agriOfficer') {
      res.status(403).json({
        message: 'Only Agri Officer can update articles',
      });
      return 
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

//getArticleById function
export async function getArticleById(req, res) {
  try {
    const article = await ArticleContent.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }
    res.json(article);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}